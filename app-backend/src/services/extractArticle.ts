import axios from 'axios';
import * as cheerio from 'cheerio';

// export async function extractArticle(urls: string[]): Promise<string> {
//   try {
//     let combinedAbstracts = '';
//     for (const url of urls) {
//       const { data } = await axios.get(url, {
//         headers: {
//           'User-Agent':
//             'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.3',
//         },
//       });
//       const $ = cheerio.load(data);
//       $('script, style, nav, footer, header, iframe').remove();

//       const abstract = $('.abstract').text().trim();

//       combinedAbstracts += `## Article: ${url}\n\n`;
//       combinedAbstracts += abstract
//         ? abstract.replace(/\s+/g, ' ') + '\n\n'
//         : 'No abstract found.\n\n';
//     }
//     return combinedAbstracts;
//   } catch (error) {
//     console.error(`Error fetching the URLs: ${urls}`, error);
//     return '';
//   }
// }

export async function extractArticleByURLs(urls: string[]): Promise<string> {
  const ids = urls.map((url) => {
    const parts = url.split('/');
    return parts[parts.length - 2];
  });

  const apiUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&id=${ids.map((id) => 'PMC:' + id).join(',')}&retmode=xml`;

  const xmlString = await axios.get(apiUrl).then((response) => response.data);

  const $ = cheerio.load(xmlString, { xmlMode: true });

  const articles = $('pmc-articleset > article');

  const results: { id: string; text: string }[] = [];

  articles.each((index, element) => {
    const article = $(element);

    const id =
      article.find("article-id[pub-id-type='pmcid']").text().trim() ||
      article.find("article-id[pub-id-type='pmid']").text().trim() ||
      ids[index];

    const text =
      article.find('abstract').text().trim() ||
      article.find('results').text().trim() ||
      'No data present';

    results.push({ id, text });
  });

  const finalString = results.map((r) => `ID: ${r.id}\nText: ${r.text}`).join('\n\n');

  return finalString;
}

export async function extractArticleByIDs(ids: string[]): Promise<string> {
  // the array contains PMCIDs or PMIDs, so separate them. example of PMCIDs: PMC:1234567, example of PMIDs: PMID:12345678
  if (ids.length === 0) {
    return '';
  }
  const pmcIds = ids.filter((id) => id.startsWith('PMC:'));
  const pmIds = ids.filter((id) => id.startsWith('PMID:'));

  const apiUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=`;

  const results: { url: string; text: string; id: string }[] = [];

  if (pmcIds.length > 0) {
    const pmcApiUrl = `${apiUrl}pmc&id=${pmcIds.join(',')}&retmode=xml`;
    const xmlStringPMC = await axios.get(pmcApiUrl).then((response) => response.data);

    const $ = cheerio.load(xmlStringPMC, { xmlMode: true });
    const articlesPMC = $('pmc-articleset > article');

    articlesPMC.each((index, element) => {
      const article = $(element);

      const id =
        article.find("article-id[pub-id-type='pmcid']").text().trim() ||
        pmcIds[index].replace('PMC:', 'PMC');

      const text =
        article.find('abstract').text().trim() ||
        article.find('sec[sec-type="results"]').text().trim() ||
        'No data present';

      results.push({ url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/`, text, id: id });
    });
  }

  if (pmIds.length > 0) {
    const pmApiUrl = `${apiUrl}pubmed&id=${pmIds.join(',')}&retmode=xml`;
    const xmlStringPM = await axios.get(pmApiUrl).then((response) => response.data);

    const $ = cheerio.load(xmlStringPM, { xmlMode: true });
    const articlesPM = $('PubmedArticleSet > PubmedArticle');

    articlesPM.each((index, element) => {
      const article = $(element);

      const id =
        article.find('MedlineCitation > PMID').text().trim() || pmIds[index].replace('PMID:', '');

      const text = article.find('Abstract > AbstractText').text().trim() || 'No data present';

      results.push({ url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`, text, id: id });
    });
  }

  const finalString = results
    .map(
      (r) => `
=== ARTICLE ===
ID: ${r.id}
URL: ${r.url}
TEXT:
${r.text}
=== END ARTICLE ===
`,
    )
    .join('\n\n');

  return finalString;
}
