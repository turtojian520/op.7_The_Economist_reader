import {copyFile, mkdir, readFile, stat, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {articlePath} from '../src/article-path.js';
import {parseArgs} from 'node:util';
import {build} from 'vite';

const {values} = parseArgs({options: {base: {type: 'string'}}});
await build({configFile: 'vite.pages.config.js', base: values.base});

const source = resolve('public');
const output = resolve('dist-pages');
const catalog = JSON.parse(await readFile(resolve(source, 'content/catalog.json'), 'utf8'));
const media = new Set();

function addMedia(path) {
  if (!path) return;
  if (!path.startsWith('/media/') || path.split('/').some(part => part === '.' || part === '..')) {
    throw new Error(`Invalid media path: ${path}`);
  }
  media.add(path);
}

async function writeJson(path, value) {
  const target = resolve(output, '.' + path);
  await mkdir(dirname(target), {recursive: true});
  await writeFile(target, JSON.stringify(value));
}

const issues = new Map(catalog.issues.map(issue => [issue.id, 0]));
const articles = new Set();
for (const issue of catalog.issues) addMedia(issue.cover);

const index = [];
for (const article of catalog.articles) {
  const {paragraphs, blocks, images, ...metadata} = article;
  const path = articlePath(article.id);
  if (!path || articles.has(article.id) || !issues.has(article.issueId)) {
    throw new Error(`Invalid article ID or issue: ${article.id}`);
  }
  if (!Array.isArray(paragraphs)) throw new Error(`Missing body for ${article.id}`);

  addMedia(article.image);
  for (const image of images ?? []) addMedia(image);
  for (const block of blocks ?? []) {
    if (block.type === 'image') addMedia(block.src);
  }
  articles.add(article.id);
  issues.set(article.issueId, issues.get(article.issueId) + 1);
  index.push(metadata);
  await writeJson(path, article);
}

if (!articles.has(catalog.featuredId) || catalog.issues.length !== issues.size ||
    catalog.issues.some(issue => issue.articleCount !== issues.get(issue.id))) {
  throw new Error('Catalog counts or featured article do not match');
}

for (const path of media) {
  const file = resolve(source, '.' + path);
  const target = resolve(output, '.' + path);
  if (!(await stat(file)).size) throw new Error(`Empty media file: ${path}`);
  await mkdir(dirname(target), {recursive: true});
  await copyFile(file, target);
}

await writeJson('/content/catalog.json', {...catalog, articles: index});
console.log(`Pages library: ${issues.size} issues, ${articles.size} entries, ${media.size} media files`);
