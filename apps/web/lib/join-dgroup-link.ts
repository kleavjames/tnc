/** Public registration form with this leader's dgroup already chosen. */
export function joinDgroupUrl(leaderId: string): string {
  const base =
    process.env.REGISTER_URL ??
    (process.env.NODE_ENV === "production"
      ? "https://register.tnc.org.ph"
      : "http://localhost:3002");
  return `${base.replace(/\/$/, "")}/dgroup?leader=${encodeURIComponent(leaderId)}`;
}

/** Written in the leader's voice, for them to send to the people they invite. */
export function joinDgroupMessage(firstName: string, url: string): string {
  return `Hi! This is ${firstName} from True North Church. I would like to invite you to join my Dgroup. Please register using this link:

${url}

See you there!`;
}
