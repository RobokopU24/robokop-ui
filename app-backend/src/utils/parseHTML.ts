import * as cheerio from 'cheerio';

interface FileLink {
  name: string;
  url: string;
  time: Date | null;
  size: string | null;
}

export const parseHTML = async (url: string): Promise<FileLink[]> => {
  const $ = await cheerio.fromURL(url);
  const pre = $('pre').first();

  const files: FileLink[] = [];
  pre.find('a[href]').each((_, element) => {
    const href = $(element).attr('href');
    if (href === '../' || !href) return;
    const nextSibling = element.nextSibling ? $(element.nextSibling) : null;
    const tail = nextSibling ? nextSibling.text().trim() : '';
    const time = new Date(tail.split(' ').slice(0, 2).join(' '));
    const size = tail.split(' ').slice(-1)[0];
    files.push({
      url: url + href,
      name: href,
      time: isNaN(time.getTime()) ? null : time,
      size: size === '-' ? null : size,
    });
  });
  return files;
};
