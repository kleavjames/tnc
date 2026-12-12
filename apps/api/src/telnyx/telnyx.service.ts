import {
  BadRequestException,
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
   * Normalizes a Philippine mobile number to E.164.
   * e.g. "(0909) 859 7494" -> "+639098597494"
   */
  formatPhoneNumber(value: string): string {
    let digits = value.replace(/\D/g, '');

    if (digits.startsWith('00')) {
      digits = digits.slice(2);
    }
    if (digits.startsWith('63')) {
      digits = digits.slice(2);
    }
    if (digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    if (!/^9\d{9}$/.test(digits)) {
      throw new BadRequestException('Mobile number is invalid');
    }

    return `+63${digits}`;
  }

  /**
   * Sends an outbound SMS via Telnyx.
   * @param to Destination phone number in any common Philippine format
   * @param text Message body
   * @param from Optional override for Sender ID or phone number
   */
  async sendSms(to: string, text: string) {
    const destination = this.formatPhoneNumber(to);

    try {
      const response = await this.telnyx.messages.send({
        from: process.env.TELNYX_SENDER_ID,
        to: destination,
        text,
        messaging_profile_id: process.env.TELNYX_MESSAGING_PROFILE_ID,
      });

      this.logger.log(
        `SMS queued to ${destination} | Message ID: ${response.data?.id}`,
      );
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to send SMS to ${destination}`, error);
      throw new InternalServerErrorException('SMS delivery failed');
    }
  }
}
