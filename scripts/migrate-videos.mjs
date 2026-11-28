import { createHash } from 'node:crypto'
import { createInterface } from 'node:readline'
import { stdin, stdout } from 'node:process'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'

const ROOT = process.cwd()
const BUCKET = 'event-videos'
const RUN_ID = new Date().toISOString().replace(/[:.]/g, '-')
const REPORT_PATH = path.join(ROOT, 'reports', `supabase-video-migration-${RUN_ID}.json`)
const MANIFEST_PATH = path.join(ROOT, 'src', 'data', 'migrated-video-assets.json')
const DRY_RUN = process.argv.includes('--dry-run')
const MAX_UPLOAD_ATTEMPTS = 4

const ASSETS = [
  ['video-originals/hero.mp4', 'hero/hero.mp4'],
  ['video-originals/hero2.mp4', 'hero/hero2.mp4'],
  ['video-originals/about-intro.mp4', 'about/about-intro.mp4'],
  ['video-originals/about-pyro.mp4', 'about/about-pyro.mp4'],
  ['video-originals/about-pyro12.webm', 'about/about-pyro12.webm'],
  ['video-originals/about-pyro2.webm', 'about/about-pyro2.webm'],
  ['video-originals/about-specialities.mp4', 'about/about-specialities.mp4'],
  ['video-originals/about-team.mp4', 'about/about-team.mp4'],
  ['video-originals/sfx-machines/co2-jet.webm', 'sfx-machines/co2-jet.webm'],
  ['video-originals/sfx-machines/cold-pyro.webm', 'sfx-machines/cold-pyro.webm'],
  ['video-originals/sfx-machines/dry-ice.webm', 'sfx-machines/dry-ice.webm'],
  ['video-originals/sfx-machines/flower-blower.webm', 'sfx-machines/flower-blower.webm'],
  ['video-originals/services/atmosphere.mp4', 'effects/services/atmosphere.mp4'],
  ['video-originals/services/car-delivery.mp4', 'effects/services/car-delivery.mp4'],
  ['video-originals/services/celebrations.mp4', 'effects/services/celebrations.mp4'],
  ['video-originals/services/celebrations1.mp4', 'effects/services/celebrations1.mp4'],
  ['video-originals/services/entries.mp4', 'effects/services/entries.mp4'],
  ['video-originals/services/pyro.mp4', 'effects/services/pyro.mp4'],
  ['video-originals/sky-logo-transition.mp4', 'effects/sky-logo-transition.mp4'],
]

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

function contentType(destination) {
  return destination.endsWith('.webm') ? 'video/webm' : 'video/mp4'
}

function readEnvFile(contents) {
  return Object.fromEntries(
    contents
      .split(/\r?\n/)
      .map((line) => line.match(/^\s*(VITE_SUPABASE_URL|VITE_SUPABASE_ANON_KEY)\s*=\s*(.*?)\s*$/))
      .filter(Boolean)
      .map(([, key, value]) => [key, value.replace(/^(['"])(.*)\1$/, '$2')])
  )
}

async function loadConfiguration() {
  let fileEnv = {}
  try {
    fileEnv = readEnvFile(await readFile(path.join(ROOT, '.env'), 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }

  const url = process.env.VITE_SUPABASE_URL || fileEnv.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY || fileEnv.VITE_SUPABASE_ANON_KEY
  if (!url || !key) {
    throw new Error('VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be configured.')
  }
  return { url, key }
}

function promptLine(question) {
  const rl = createInterface({ input: stdin, output: stdout })
  return new Promise((resolve) => rl.question(question, (answer) => {
    rl.close()
    resolve(answer.trim())
  }))
}

async function promptPassword() {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Run this migration from an interactive terminal to enter the password securely.')
  }

  stdout.write('Password (input hidden): ')
  stdin.setRawMode(true)
  stdin.resume()
  stdin.setEncoding('utf8')

  return new Promise((resolve, reject) => {
    let password = ''
    const handleInput = (chunk) => {
      for (const character of chunk) {
        if (character === '\u0003') {
          cleanup()
          stdout.write('\n')
          reject(new Error('Migration cancelled.'))
          return
        }
        if (character === '\r' || character === '\n') {
          cleanup()
          stdout.write('\n')
          resolve(password)
          return
        }
        if (character === '\u007f' || character === '\b') {
          password = password.slice(0, -1)
          continue
        }
        password += character
      }
    }

    const cleanup = () => {
      stdin.removeListener('data', handleInput)
      stdin.setRawMode(false)
      stdin.pause()
    }

    stdin.on('data', handleInput)
  })
}

async function hashRemoteObject(storage, destination) {
  const { data, error } = await storage.download(destination)
  if (error) {
    throw new Error(`Could not download existing object for verification: ${error.message}`)
  }
  return sha256(Buffer.from(await data.arrayBuffer()))
}

function summarizeError(error) {
  const details = []
  let current = error
  while (current && details.length < 4) {
    details.push({
      name: current.name || 'Error',
      message: current.message || String(current),
      code: current.code || current.cause?.code || null,
      statusCode: current.statusCode || null,
    })
    current = current.cause
  }
  return details
}

function isRetryableUploadError(error) {
  const status = Number(error?.statusCode)
  if (status === 409) return true
  if (status >= 400 && status < 500) return false
  return (
    !status ||
    status >= 500 ||
    /fetch failed|network|timeout|econnreset|eai_again|socket hang up/i.test(
      `${error?.message || ''} ${error?.cause?.message || ''} ${error?.cause?.code || ''}`
    )
  )
}

async function matchingExistingObject(storage, asset) {
  const parent = path.posix.dirname(asset.destination)
  const filename = path.posix.basename(asset.destination)
  const { data, error } = await storage.list(parent === '.' ? '' : parent, {
    limit: 1000,
    search: filename,
  })
  if (error) {
    throw new Error(`Could not check existing object ${asset.destination}: ${error.message}`)
  }
  const existing = (data || []).find((item) => item.name === filename)
  if (!existing) return false

  const remoteHash = await hashRemoteObject(storage, asset.destination)
  if (remoteHash !== asset.hash) {
    throw new Error(`CONFLICT: existing object differs from local file; not overwritten: ${asset.destination}`)
  }
  return true
}

async function uploadWithoutOverwrite(storage, asset, bytes, mimeType, fileReport) {
  let lastError
  for (let attempt = 1; attempt <= MAX_UPLOAD_ATTEMPTS; attempt += 1) {
    fileReport.uploadAttempts = attempt
    try {
      const { error } = await storage.upload(
        asset.destination,
        new Blob([bytes], { type: mimeType }),
        {
          contentType: mimeType,
          cacheControl: '3600',
          upsert: false,
        }
      )
      if (error) throw error
      fileReport.status = 'uploaded_not_yet_verified'
      return false
    } catch (error) {
      lastError = error
      if (String(error.message).startsWith('CONFLICT:')) {
        fileReport.status = 'conflict_existing_object_not_overwritten'
        throw error
      }

      if (isRetryableUploadError(error)) {
        try {
          if (await matchingExistingObject(storage, asset)) {
            fileReport.status = 'existing_object_reconciled_after_upload_error'
            return true
          }
        } catch (reconciliationError) {
          if (String(reconciliationError.message).startsWith('CONFLICT:')) {
            fileReport.status = 'conflict_existing_object_not_overwritten'
            throw reconciliationError
          }
          lastError = new Error(
            `${error.message}; checking for a completed upload also failed: ${reconciliationError.message}`,
            { cause: error }
          )
        }
      }

      if (!isRetryableUploadError(error) || attempt === MAX_UPLOAD_ATTEMPTS) {
        break
      }
      await new Promise((resolve) => setTimeout(resolve, 500 * (2 ** (attempt - 1))))
    }
  }

  fileReport.status = 'upload_failed'
  fileReport.uploadErrorDetails = summarizeError(lastError)
  if (
    Number(lastError?.statusCode) === 415 ||
    lastError?.code === 'InvalidMimeType'
  ) {
    fileReport.manualAction =
      `In Supabase Dashboard, open Storage > ${BUCKET} > bucket settings and add ${mimeType} to Allowed MIME types. Retain existing types; also allow video/mp4 and video/webm for this migration.`
  }
  const manualAction = fileReport.manualAction ? ` ${fileReport.manualAction}` : ''
  throw new Error(
    `Upload failed after ${fileReport.uploadAttempts} attempt(s): ${summarizeError(lastError)
      .map((item) => `${item.name}: ${item.message}${item.code ? ` [${item.code}]` : ''}`)
      .join(' <- ')}.${manualAction}`
  )
}

async function verifyPublicAsset(fetcher, publicUrl, expectedSize, expectedType) {
  const head = await fetcher(publicUrl, { method: 'HEAD' })
  const headResult = {
    status: head.status,
    contentLength: Number(head.headers.get('content-length')),
    contentType: head.headers.get('content-type'),
    headCacheControl: head.headers.get('cache-control'),
  }

  if (!head.ok) {
    throw new Error(`Public HEAD request failed with HTTP ${head.status}.`)
  }
  if (headResult.contentLength !== expectedSize) {
    throw new Error(`Public content length mismatch (${headResult.contentLength} vs ${expectedSize}).`)
  }
  if (!headResult.contentType?.toLowerCase().startsWith(expectedType)) {
    throw new Error(`Public content type mismatch (${headResult.contentType || 'missing'}).`)
  }
  const range = await fetcher(publicUrl, {
    headers: { Range: 'bytes=0-127' },
  })
  const rangeStatus = range.status
  const contentRange = range.headers.get('content-range')
  const rangeCacheControl = range.headers.get('cache-control')
  const maxAgeMatch = rangeCacheControl?.match(/max-age=(\d+)/i)
  const rangeCacheMaxAgeSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : null

  if (rangeCacheMaxAgeSeconds === null || rangeCacheMaxAgeSeconds < 3600) {
    await range.body?.cancel()
    throw new Error(
      `Public playback cache lifetime is below 3600 seconds (${rangeCacheControl || 'missing'}).`
    )
  }

  if (range.status === 206) {
    const reader = range.body?.getReader()
    if (reader) {
      await reader.read()
      await reader.cancel()
    }
    if (!contentRange?.startsWith(`bytes 0-127/${expectedSize}`)) {
      throw new Error(`Unexpected range response header (${contentRange || 'missing'}).`)
    }
  } else {
    await range.body?.cancel()
  }

  return {
    ...headResult,
    rangeStatus,
    contentRange,
    rangeSupported: rangeStatus === 206,
    rangeCacheControl,
    rangeCacheMaxAgeSeconds,
  }
}

const report = {
  generatedAt: new Date().toISOString(),
  bucket: BUCKET,
  status: 'running',
  files: ASSETS.map(([source, destination]) => ({
    source,
    destination,
    sizeBytes: null,
    sha256: null,
    status: 'not_started',
  })),
}

async function saveReport() {
  await mkdir(path.dirname(REPORT_PATH), { recursive: true })
  await writeFile(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`)
}

async function main() {
  const localAssets = []
  for (let index = 0; index < ASSETS.length; index += 1) {
    const [source, destination] = ASSETS[index]
    const bytes = await readFile(path.join(ROOT, source))
    localAssets.push({
      source,
      destination,
      size: bytes.length,
      hash: sha256(bytes),
    })
    report.files[index].sizeBytes = bytes.length
    report.files[index].sha256 = localAssets[index].hash
    report.files[index].status = DRY_RUN ? 'planned_not_uploaded' : 'preflight'
  }

  if (DRY_RUN) {
    report.status = 'dry_run_not_uploaded'
    return
  }

  const { url, key } = await loadConfiguration()
  const supabase = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })

  const email = await promptLine('Owner/Admin email: ')
  let password = await promptPassword()
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  password = ''
  if (authError || !authData.user) {
    throw new Error(`Sign-in failed: ${authError?.message || 'No authenticated user returned.'}`)
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', authData.user.id)
    .maybeSingle()
  if (profileError) throw new Error(`Could not verify account role: ${profileError.message}`)
  if (!profile || !['owner', 'admin'].includes(profile.role)) {
    throw new Error('An Owner or Admin profile is required for the requested top-level folders.')
  }

  const storage = supabase.storage.from(BUCKET)
  const existingByPath = new Map()
  for (const asset of localAssets) {
    try {
      if (await matchingExistingObject(storage, asset)) {
      existingByPath.set(asset.destination, true)
      }
    } catch (error) {
      if (String(error.message).startsWith('CONFLICT:')) {
        report.files.find((file) => file.destination === asset.destination).status =
          'conflict_existing_object_not_overwritten'
      }
      throw error
    }
  }

  const manifest = {}
  for (const asset of localAssets) {
    const fileReport = report.files.find((file) => file.destination === asset.destination)
    const mimeType = contentType(asset.destination)
    const bytes = await readFile(path.join(ROOT, asset.source))
    if (bytes.length !== asset.size || sha256(bytes) !== asset.hash) {
      fileReport.status = 'local_source_changed_after_preflight'
      throw new Error(`Local source changed after preflight: ${asset.source}`)
    }

    if (!existingByPath.has(asset.destination)) {
      const reconciledExisting = await uploadWithoutOverwrite(
        storage,
        asset,
        bytes,
        mimeType,
        fileReport
      )
      if (reconciledExisting) existingByPath.set(asset.destination, true)
    } else {
      fileReport.status = 'existing_object_not_yet_publicly_verified'
    }

    const remoteHash = await hashRemoteObject(storage, asset.destination)
    if (remoteHash !== asset.hash) {
      fileReport.status = 'verification_failed_hash_mismatch'
      throw new Error(`Byte verification failed for ${asset.destination}.`)
    }

    const { data: urlData } = storage.getPublicUrl(asset.destination)
    const publicVerification = await verifyPublicAsset(
      fetch,
      urlData.publicUrl,
      asset.size,
      mimeType
    )
    manifest[asset.destination] = urlData.publicUrl
    fileReport.status = existingByPath.has(asset.destination)
      ? 'already_present_verified'
      : 'uploaded_verified'
    fileReport.publicUrl = urlData.publicUrl
    fileReport.publicVerification = publicVerification
    fileReport.byteIdentical = true
    if (asset.destination.endsWith('.webm')) {
      fileReport.transparencyPreserved = 'byte-identical source; alpha metadata/decoding not independently inspected'
    }
  }

  await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`)
  report.status = 'complete_all_files_verified'
  await supabase.auth.signOut()
}

try {
  await main()
} catch (error) {
  report.status = 'failed_or_incomplete'
  report.error = error.message
  report.errorDetails = summarizeError(error)
  for (const file of report.files) {
    if (file.status === 'preflight') file.status = 'not_uploaded'
  }
  process.exitCode = 1
} finally {
  await saveReport()
  console.table(
    report.files.map(({ source, destination, sizeBytes, status }) => ({
      source,
      destination,
      sizeBytes,
      status,
    }))
  )
  console.log(`Migration status: ${report.status}`)
  console.log(`Report: ${path.relative(ROOT, REPORT_PATH)}`)
  if (report.status === 'complete_all_files_verified') {
    console.log('All objects are byte-verified. Rebuild and deploy to activate Supabase URLs.')
  }
}
