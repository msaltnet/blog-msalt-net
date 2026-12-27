// Pages with little original text stay public, but carry no ads and are not offered to search engines.
export const MIN_INDEXABLE_LENGTH = 500;
export const CURATED_CATEGORIES = ['이달의 노래', '좋은 씨앗'];

/** Number of non-space characters the author wrote: code blocks, markup, images and URLs do not count. */
export function textLength(body = '') {
  return body
    .replace(/```[\s\S]*?```|<pre[\s\S]*?<\/pre>/g, '')
    .replace(/<[^>]+>|!\[.*?\]\(.*?\)|https?:\/\/\S+|\s/g, '')
    .length;
}

/** Short posts and collections of quotes or songs. */
export function isThinPost({ body, data }) {
  return CURATED_CATEGORIES.includes(data.category) || textLength(body) < MIN_INDEXABLE_LENGTH;
}
