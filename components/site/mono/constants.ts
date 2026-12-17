export const FULL_NAME = "Bautista de la Torre";
export const LOCATION = "Córdoba, Argentina";
export const MAIL_TO = "bautidelatorre@gmail.com";
const MAIL_SUBJECT = "Let's work together";
const MAIL_BODY = "Hi Bautista,\n\nI'd love to tell you about a project I have in mind.\n\n";

export const GMAIL_COMPOSE_HREF = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
  MAIL_TO
)}&su=${encodeURIComponent(MAIL_SUBJECT)}&body=${encodeURIComponent(MAIL_BODY)}`;

export const SOCIAL_LINKS = [
  { label: "Behance", href: "https://www.behance.net/bautistadelatorre" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/bautistadelatorre01" },
];

export const SECTIONS = [
  { id: "home", label: "Home" },
  { id: "niche", label: "Niche" },
  { id: "work", label: "Work" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
] as const;

export function roleFromHeadline(headline: string) {
  return headline.split("|")[0]!.trim() || "Industrial Designer";
}
