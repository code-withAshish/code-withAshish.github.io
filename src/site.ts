// Everything personal lives here. Change a value and it changes everywhere.
export const site = {
  name: 'Ashish Bhushan Kumar',
  // The big name on the home page, one word per entry. The full name is the heading's label.
  hero: ['Ashish', 'Kumar'],
  description:
    'Ashish Bhushan Kumar builds systems software in Zig, Rust and Go, and writes about what the measurements showed.',
  lede: 'I build systems software in Zig, Rust and Go, and write down what I learn.',
  // Set PUBLIC_CONTACT_EMAIL in .env (see .env.example). When it is empty the address is hidden.
  email: (import.meta.env.PUBLIC_CONTACT_EMAIL as string | undefined)?.trim() ?? '',
  github: 'https://github.com/code-withAshish',
  resume: '/resume.pdf', // the file lives in public/resume.pdf. Set to '' to hide the Resume buttons.
  links: [
    { label: 'GitHub', href: 'https://github.com/code-withAshish' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/code-withashish/' },
    { label: 'X', href: 'https://x.com/codewithashish' },
  ],
};
