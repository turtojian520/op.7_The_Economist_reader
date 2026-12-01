export function articlePath(id) {
  if (typeof id !== 'string' || id.length > 80 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return null;
  return `/content/articles/${id}.json`;
}
