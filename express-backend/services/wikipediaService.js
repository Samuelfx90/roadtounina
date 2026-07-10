import * as cheerio from 'cheerio';
const WIKIPEDIA_API_URL = 'https://it.wikipedia.org/w/api.php';

export const getRandomPage = async () => {
    const params = new URLSearchParams({
        action: 'query',
        format: 'json',
        list: 'random',
        rnnamespace: 0,
        rnfilterredir: 'nonredirects',
        rnlimit: 1
    });

    try {
        const response = await fetch(`${WIKIPEDIA_API_URL}?${params.toString()}`);
        const data = await response.json();
        const randomPage = data.query.random[0];
        return randomPage.title;
    } catch (error) {
        console.error('Errore durante il recupero della pagina casuale:', error);
        throw error;
    }
};

export const getPageData = async (pageTitle) => {
    const params = new URLSearchParams({
        action: 'parse',
        format: 'json',
        page: pageTitle,
        prop: 'text|links',
        disableeditsection: true,
        redirects: true
    });

    try {
        const response = await fetch(`${WIKIPEDIA_API_URL}?${params.toString()}`);
        const data = await response.json();
        if (data.error) throw new Error(data.error.info);
        const html = data.parse.text['*'];
        const links = data.parse.links
        .filter(link => link.ns === 0 && link.exists !== undefined)
        .map(link => link['*']);
        const $ = cheerio.load(html);
        $('.mw-editsection, .reflist, .reference, .navbox, .infobox, .sistersitebox, .metadata').remove();
        $('a').each((i, el) => {
            const $el = $(el);
            const title = $el.attr('title');
            if (title && links.includes(title)) {
                $el.removeAttr('href');
                $el.attr('data-wiki-link', title);
                $el.addClass('wiki-game-link'); 
            } else {
                $el.replaceWith($el.text());
            }
        });
        const sanitizedHtml = $('body').html();
        return {
             title: data.parse.title,
             html: sanitizedHtml,
             links: links
        };
    } catch (error) {
        console.error(`Errore durante il recupero dei link della pagina: ${pageTitle}`, error);
        throw error;
    }
};