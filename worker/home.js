// The store has one address. Pages opened at www or at the first address go to it, so old links keep working.
// Data and files stay where they are: a page that was already open on the old address can still finish its order.
export const HOME = 'maisonzmane.store';
const OLD = ['www.' + HOME, 'maison-zmane.visa-abache.workers.dev'];
export const moved = (method, url) => OLD.includes(url.hostname) && ['GET', 'HEAD'].includes(method) && !/^\/(admin\/)?(api|photos)\//.test(url.pathname) && (!/\.\w+$/.test(url.pathname) || /\.(html|xml|txt)$/.test(url.pathname));
