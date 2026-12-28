import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { textLength } from '../src/utils/indexing.mjs';

const output = new URL('../docs/', import.meta.url);
const readPage = (path) => readFile(new URL(path, output), 'utf8');
const meta = (html, attribute, value) => {
  const tags = html.match(/<meta\s+[^>]*>/g) ?? [];
  return tags.find((tag) => tag.includes(`${attribute}="${value}"`)) ?? '';
};

test('homepage has site metadata and a usable share image', async () => {
  const html = await readPage('index.html');
  assert.match(meta(html, 'name', 'description'), /개발/);
  assert.match(meta(html, 'property', 'og:type'), /content="website"/);
  assert.match(meta(html, 'property', 'og:image'), /https:\/\/blog\.msalt\.net\/images\/sidebar\/blog-image\.jpg/);
  assert.match(meta(html, 'name', 'twitter:image'), /https:\/\/blog\.msalt\.net\//);
  assert.doesNotMatch(html, /"@type":"BlogPosting"/);
});

test('posts have concise descriptions and article identity', async () => {
  const html = await readPage('101.html');
  const description = meta(html, 'name', 'description');
  assert.ok(description.length < 250, `description tag is ${description.length} characters`);
  assert.match(meta(html, 'property', 'og:type'), /content="article"/);
  assert.match(meta(html, 'property', 'article:published_time'), /2015-08-18/);
  assert.match(meta(html, 'property', 'og:image:alt'), /content=/);
  assert.match(html, /"@type":"BlogPosting"/);
  assert.match(html, /"author":\{"@type":"Person"/);
});

test('posts without a cover image use the default share image', async () => {
  const html = await readPage('1.html');
  assert.match(meta(html, 'property', 'og:image'), /blog-image\.jpg/);
  assert.match(meta(html, 'name', 'twitter:card'), /summary_large_image/);
});

test('search results are excluded from indexing', async () => {
  const html = await readPage('search.html');
  assert.match(meta(html, 'name', 'robots'), /noindex/);
});

test('custom domain is part of the source and built site', async () => {
  const source = await readFile(new URL('../public/CNAME', import.meta.url), 'utf8');
  const built = await readFile(new URL('CNAME', output), 'utf8');
  assert.equal(source.trim(), 'blog.msalt.net');
  assert.equal(built.trim(), source.trim());
});

test('custom domain pages load assets and links from the domain root', async () => {
  const home = await readPage('index.html');
  const post = await readPage('101.html');
  assert.match(home, /href="\/_astro\/[^\"]+\.css"/);
  assert.match(home, /href="\/category\//);
  assert.match(post, /src="\/images\/posts\/101\/002\.jpg"/);
  assert.doesNotMatch(home + post, /\/blog-msalt-net\//);
});

test('thin posts and tag pages stay public without ads or indexing', async () => {
  const sitemap = await readPage('sitemap.xml');
  assert.doesNotMatch(sitemap, /\/tag\//);
  // 36: one quote, 174: song list, 237: quoted poem
  for (const id of ['36', '174', '237']) {
    const html = await readPage(`${id}.html`);
    assert.match(meta(html, 'name', 'robots'), /noindex, follow/, id);
    assert.doesNotMatch(html, /adsbygoogle/, id);
    assert.ok(!sitemap.includes(`<loc>https://blog.msalt.net/${id}</loc>`), id);
  }
  const tag = await readPage('tag/C%2523.html');
  assert.match(meta(tag, 'name', 'robots'), /noindex, follow/);
});

test('substantial posts keep ads and stay indexable', async () => {
  const html = await readPage('360.html');
  assert.equal(meta(html, 'name', 'robots'), '');
  assert.match(html, /adsbygoogle\.js/);
  assert.match(await readPage('sitemap.xml'), /<loc>https:\/\/blog\.msalt\.net\/360<\/loc>/);
});

test('every page links the privacy policy', async () => {
  for (const page of ['index.html', '36.html', '360.html', 'search.html']) {
    assert.match(await readPage(page), /href="https:\/\/msalt\.net\/privacy\/"/, page);
  }
});

test('text length ignores code, markup, images and urls', () => {
  assert.equal(textLength('가 나\n```js\ncode\n```\n<b>다</b> ![x](/a.png) https://a.b/c'), 3);
});

test('only the publication story includes author links outside the original content', async () => {
  const post = await readPage('333.html');
  const panel = post.match(/<aside [^>]*class="author-links"[^>]*>([\s\S]*?)<\/aside>/);
  assert.ok(panel);
  assert.match(panel[1], /href="https:\/\/msalt\.net\/about\/"/);
  assert.match(panel[1], /href="https:\/\/msalt\.net\/projects\/"/);
  assert.ok(post.indexOf('class="entry-nav"') > panel.index);
  assert.match(post, /rel="canonical" href="https:\/\/blog\.msalt\.net\/333"/);
  for (const path of ['index.html', '101.html', 'rss']) {
    assert.doesNotMatch(await readPage(path), /class="author-links"/);
  }
});
