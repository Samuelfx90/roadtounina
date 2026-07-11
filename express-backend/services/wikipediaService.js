import * as cheerio from 'cheerio';

const WIKIPEDIA_API_URL = 'https://it.wikipedia.org/w/api.php';
const USER_AGENT = "RoadToUnina/1.0 (vera.email@studenti.unina.it)";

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
        // Passiamo l'header User-Agent al fetch
        const response = await fetch(`${WIKIPEDIA_API_URL}?${params.toString()}`, {
            headers: { 'User-Agent': USER_AGENT }
        });

        // Intercettiamo gli errori HTTP (es. 429 Too Many Requests) prima di fare il parse JSON
        if (!response.ok) {
            throw new Error(`Errore API Wikipedia: ${response.status} ${response.statusText}`);
        }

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
        // Passiamo l'header User-Agent anche qui
        const response = await fetch(`${WIKIPEDIA_API_URL}?${params.toString()}`, {
            headers: { 'User-Agent': USER_AGENT }
        });

        // Intercettiamo gli errori HTTP prima di fare il parse JSON
        if (!response.ok) {
            throw new Error(`Errore API Wikipedia: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        if (data.error) throw new Error(data.error.info);

        const html = data.parse.text['*'];
        const links = data.parse.links
        .filter(link => link.ns === 0 && link.exists !== undefined)
        .map(link => link['*']);

        const $ = cheerio.load(html);
        
        // Pulizia del DOM invariata
        $('.mw-editsection, .reflist, .reference, .navbox, .infobox, .sistersitebox, .metadata').remove();
        $('a').each((i, el) => {
            const $el = $(el);
            const title = $el.attr('title');
            
            if (title && links.includes(title)) {
                // Link valido: lo trasformiamo per il gioco
                $el.removeAttr('href');
                $el.attr('data-wiki-link', title);
                $el.addClass('wiki-game-link'); 
            } else {
                // Link non valido. Contiene un'immagine?
                if ($el.find('img').length > 0) {
                    // Sostituiamo il tag <a> con il suo contenuto (l'immagine stessa)
                    // Così l'immagine resta, ma non è più cliccabile!
                    $el.replaceWith($el.html());
                } else {
                    // Niente immagine, lo riduciamo a semplice testo
                    $el.replaceWith($el.text());
                }
            }
        });

        // Fissiamo i percorsi delle immagini (aggiungiamo https: se usano //)
        $('img').each((i, el) => {
            const $img = $(el);
            let src = $img.attr('src');
            if (src && src.startsWith('//')) {
                $img.attr('src', 'https:' + src);
            }
            // Rimuoviamo srcset per semplificare il rendering e prevenire caricamenti anomali
            $img.removeAttr('srcset');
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