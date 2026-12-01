import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import Telnyx from 'telnyx';

@Injectable()
export class TelnyxService {
  private readonly telnyx: Telnyx;
  private readonly logger = new Logger(TelnyxService.name);

  constructor() {
    this.telnyx = new Telnyx({
      apiKey: process.env.TELNYX_API_KEY,
    });
  }

  /**
   * Sends an outbound SMS via Telnyx.
   * @param to Destination phone number in E.164 format (e.g., "+639171234567")
   * @param text Message body
   * @param from Optional override for Sender ID or phone number
   */
  async sendSms(to: string, text: string) {
    try {
      const response = await this.telnyx.messages.send({
        from: process.env.TELNYX_SENDER_ID,
        to,
        text,
        messaging_profile_id: process.env.TELNYX_MESSAGING_PROFILE_ID,
      });

      this.logger.log(`SMS queued to ${to} | Message ID: ${response.data?.id}`);
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to send SMS to ${to}`, error);
      throw new InternalServerErrorException('SMS delivery failed');
    }
  }
}
