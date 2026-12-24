// Helpline numbers are written here by hand. The AI must never make one up.
// Checked on web pages on 24 December 2026. Call each one before launch, and re-check now and then.

export interface Helpline {
  name: string
  hours: string
  numbers: { label: string; tel: string }[]
}

export const HELPLINES: Helpline[] = [
  {
    name: "Tele-MANAS (Government of India)",
    hours: "24x7, free, 20 languages",
    numbers: [
      { label: "14416", tel: "14416" },
      { label: "1-800-891-4416", tel: "18008914416" },
    ],
  },
  {
    name: "Emergency",
    hours: "If someone is in danger right now",
    numbers: [{ label: "112", tel: "112" }],
  },
  {
    name: "Vandrevala Foundation",
    hours: "24x7, call or WhatsApp",
    numbers: [{ label: "+91 9999 666 555", tel: "+919999666555" }],
  },
  {
    name: "iCall",
    hours: "Monday to Saturday, 8am to 9pm",
    numbers: [{ label: "9152987821", tel: "9152987821" }],
  },
]

export const CHILD_HELPLINE: Helpline = {
  name: "Child Helpline",
  hours: "For anyone under 18",
  numbers: [{ label: "1098", tel: "1098" }],
}

export const OUTSIDE_INDIA_URL = "https://findahelpline.com"
