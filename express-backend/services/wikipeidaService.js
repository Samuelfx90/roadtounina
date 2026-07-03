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
        return {
             title: data.parse.title,
             html: html,
             links: links
        };
    } catch (error) {
        console.error(`Errore durante il recupero dei link della pagina: ${pageTitle}`, error);
        throw error;
    }
};