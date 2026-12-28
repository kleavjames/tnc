import { Injectable } from '@nestjs/common';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  URL_TTL_SECONDS,
  assertUploadKey,
  attachmentDisposition,
  contentTypeOrDefault,
  objectKeyFor,
  r2ConfigFromEnv,
  type R2Config,
} from './storage.keys.js';

export type SignedUrl = {
  url: string;
  expiresAt: string;
};

export type UploadTicket = SignedUrl & {
  key: string;
};

@Injectable()
export class StorageService {
  private readonly config: R2Config;
  private readonly client: S3Client;

  constructor() {
    this.config = r2ConfigFromEnv();
    this.client = new S3Client({
      region: 'auto',
      endpoint: this.config.endpoint,
      credentials: {
        accessKeyId: this.config.accessKeyId,
        secretAccessKey: this.config.secretAccessKey,
      },
      // Presigned browser uploads cannot send the default CRC32 checksum header.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
  }

  async createUpload(
    filename: string,
    contentType: string,
    prefix?: string,
  ): Promise<UploadTicket> {
    const key = objectKeyFor(filename, prefix);
    const type = contentTypeOrDefault(contentType);
    const url = await getSignedUrl(
      this.client,
      new PutObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
        ContentType: type,
      }),
      { expiresIn: URL_TTL_SECONDS },
    );

    return { key, url, expiresAt: expiresAt() };
  }

  async describe(key: string): Promise<{ size: number; contentType: string }> {
    assertUploadKey(key);
    const result = await this.client.send(
      new HeadObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
      }),
    );

    return {
      size: result.ContentLength ?? 0,
      contentType: result.ContentType || 'application/octet-stream',
    };
  }

  async download(key: string): Promise<SignedUrl> {
    assertUploadKey(key);
    const url = await getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
        ResponseContentDisposition: attachmentDisposition(key),
      }),
      { expiresIn: URL_TTL_SECONDS },
    );

    return { url, expiresAt: expiresAt() };
  }

  async view(key: string): Promise<SignedUrl> {
    assertUploadKey(key);
    const url = await getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
      }),
      { expiresIn: URL_TTL_SECONDS },
    );

    return { url, expiresAt: expiresAt() };
  }

  async remove(key: string): Promise<{ deleted: true }> {
    assertUploadKey(key);
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
      }),
    );

    return { deleted: true };
  }
}

function expiresAt(): string {
  return new Date(Date.now() + URL_TTL_SECONDS * 1000).toISOString();
}
