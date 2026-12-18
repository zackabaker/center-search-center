// Keep the historical URLs for bookmarks and search indexing.
export const sections = [
  { href: '/begin', label: 'Start', routes: ['begin', 'intro-center-study-zack-baker'], icon: 'M4 20V4m0 1c6-4 10 4 16 0v10c-6 4-10-4-16 0' },
  { href: '/guide', label: 'Explore', routes: ['guide', 'concepts', 'glossary', 'topics', 'lineage', 'generative-anthropology', 'companies', 'community'], icon: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16 8l-2.5 5.5L8 16l2.5-5.5Z' },
  { href: '/search', label: 'Search', routes: ['search', 'ask', 'q', 'oracle'], icon: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5 5' },
  { href: '/browse', label: 'Library', routes: ['browse', 'lectures', 'new', 'post', 'anthropomorphics', 'chronicles', 'author', 'download'], icon: 'M3 4h4v16H3Zm7 0h3v16h-3Zm5 1 3-1 4 15-3 1Z' },
  { href: '/my-study', label: 'My Study', routes: ['my-study', 'reading-list', 'profile', 'past-questions', 'idioms'], icon: 'M5 4a2 2 0 0 1 2-2h12v20l-7-4.5L5 22V4Z' },
];

export function activeSection(pathname: string) {
  return sections.find(item => item.routes.includes(pathname.split('/')[1]))?.href;
}
