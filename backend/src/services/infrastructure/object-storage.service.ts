import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { Injectable, ServiceUnavailableException } from '@nestjs/common'
import { Readable } from 'node:stream'

@Injectable()
export class ObjectStorageService {
  private readonly bucket = process.env.S3_BUCKET ?? ''
  private readonly client = process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY
    ? new S3Client({
      endpoint: process.env.S3_ENDPOINT ?? 'https://s3.cloud.ru',
      region: process.env.S3_REGION ?? 'ru-central-1',
      forcePathStyle: true,
      credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY },
    })
    : null

  get enabled() { return Boolean(this.client && this.bucket) }

  async put(key: string, body: Buffer, contentType: string) {
    if (!this.client || !this.bucket) throw new ServiceUnavailableException('Object Storage is not configured')
    await this.client.send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType }))
    return `/api/media/${encodeURIComponent(key)}`
  }

  async get(key: string) {
    if (!this.client || !this.bucket) throw new ServiceUnavailableException('Object Storage is not configured')
    const result = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }))
    if (!result.Body) throw new ServiceUnavailableException('Stored media is unavailable')
    const body = result.Body instanceof Readable ? result.Body : Readable.fromWeb(result.Body as import('node:stream/web').ReadableStream)
    return { body, contentType: result.ContentType ?? 'application/octet-stream', contentLength: result.ContentLength }
  }
}
