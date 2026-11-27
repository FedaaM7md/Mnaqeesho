const shared = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';

export const socialIcons = {
  instagram: `<svg ${shared}><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" stroke="none"/></svg>`,
  linkedin: `<svg ${shared}><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7.5 10v7M7.5 7.2v.1M11.5 17v-4a2.5 2.5 0 0 1 5 0v4"/></svg>`,
  dribbble: `<svg ${shared}><circle cx="12" cy="12" r="9"/><path d="M5 7.5c4.5 2 8.5 2.5 13.5 1.2M3.5 13c5-1.5 10 0 13.5 4M9 3.8c3 4.2 5.2 9.2 6 16"/></svg>`,
  behance: `<svg ${shared}><path d="M3 5.5h5.2a3 3 0 0 1 0 6H3V5.5Zm0 6h5.8a3.2 3.2 0 0 1 0 6.4H3v-6.4Z"/><path d="M14.5 12.5h6a3 3 0 0 0-6 0Zm0 0c0 2 1.2 3.4 3.2 3.4 1.2 0 2-.5 2.6-1.3M15 6.5h5"/></svg>`,
  whatsapp: `<svg ${shared}><path d="M20 11.6a8 8 0 0 1-11.8 7L4 20l1.4-4.1A8 8 0 1 1 20 11.6Z"/><path d="M9 8.7c.2-.5.5-.6.8-.6h.5c.2 0 .4 0 .6.5l.7 1.7c.1.2 0 .5-.1.7l-.5.6c-.1.2-.3.3-.1.6.4.7 1.3 1.6 2.1 2 .3.1.4 0 .6-.1l.7-.8c.2-.2.4-.2.6-.1l1.6.8c.2.1.4.2.4.3.1.2.1 1-.3 1.5-.4.5-1 1-1.8 1-.9 0-2.6-.5-4.2-2s-2.1-3.1-2.1-4c0-.8.4-1.6.9-2Z" fill="currentColor" stroke="none"/></svg>`,
  youtube: `<svg ${shared}><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9 5 3-5 3V9Z" fill="currentColor" stroke="none"/></svg>`,
  facebook: `<svg ${shared}><path d="M14.5 21v-7h2.4l.4-3h-2.8V9.2c0-.9.3-1.5 1.6-1.5H17V5.1c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1V11H8.2v3h2.4v7"/></svg>`,
  tiktok: `<svg ${shared}><path d="M14 4v9.5a4 4 0 1 1-3.5-4"/><path d="M14 4c.4 2.3 1.9 3.8 4.2 4.1"/></svg>`
};

export function socialIcon(name) {
  return socialIcons[name] || socialIcons.instagram;
}
