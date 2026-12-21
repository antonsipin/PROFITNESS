import { Controller, Get, Header, NotFoundException, Param, StreamableFile } from '@nestjs/common'
import { ObjectStorageService } from '../../services/infrastructure/object-storage.service'

@Controller('media')
export class MediaController {
  constructor(private readonly storage: ObjectStorageService) {}

  @Get(':key')
  async getMedia(@Param('key') key: string) {
    if (!/^[a-zA-Z0-9_.-]+$/.test(key)) throw new NotFoundException()
    const file = await this.storage.get(key)
    return new StreamableFile(file.body, { type: file.contentType, length: file.contentLength })
  }
}
