import * as cheerio from 'cheerio';

const WIKIPEDIA_API_URL = 'https://it.wikipedia.org/w/api.php';
const USER_AGENT = "RoadToUnina/1.0 (vera.email@studenti.unina.it)";

export const getRandomPage = async (retries = 10) => {
    
    const params = new URLSearchParams({
        action: 'query',
        format: 'json',
        generator: 'random',         // Usiamo il generatore...
        grnnamespace: 0,             // ...solo voci enciclopediche
        grnfilterredir: 'nonredirects',
        grnlimit: 1,                 // ...una alla volta
        prop: 'links|linkshere|pageprops', // Chiediamo i metadati della pagina trovata
        plnamespace: 0,              // I link uscenti devono puntare ad altre voci
        pllimit: 1,                  // Ne basta 1 per verificare che esistano
        lhnamespace: 0,              // I link entranti devono venire da altre voci
        lhlimit: 1                   // Ne basta 1
    });

    try {
        const response = await fetch(`${WIKIPEDIA_API_URL}?${params.toString()}`, {
            headers: { 'User-Agent': USER_AGENT }
        });

        if (response.status === 429) {
            throw new Error("Rate limit di Wikipedia raggiunto. Riprova più tardi.");
        }

        if (!response.ok) {
            throw new Error(`Errore API Wikipedia: ${response.status} ${response.statusText}`);
        }

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
            throw new Error("Risposta API invalida (possibile blocco temporaneo di Wikipedia).");
        }

        const data = await response.json();
        const pages = data.query?.pages;

        if (!pages) throw new Error("Nessuna pagina restituita dall'API.");

        // Con il 'generator', la risposta ha una struttura ad albero basata sul pageId
        const pageId = Object.keys(pages)[0];
        const page = pages[pageId];

        // INTEGRAZIONE CONTROLLI: Usiamo le flag ufficiali di Wikipedia
        const isDisambiguation = page.pageprops && page.pageprops.hasOwnProperty('disambiguation');
        const hasOutgoingLinks = page.links && page.links.length > 0;
        const hasIncomingLinks = page.linkshere && page.linkshere.length > 0; // Evita pagine "orfane"

        // Se la pagina è validata, la restituiamo mantenendo la coerenza col tuo codice originale
        if (!isDisambiguation && hasOutgoingLinks && hasIncomingLinks) {
            console.log(`Pagina WikiRace perfetta trovata: ${page.title}`);
            return page.title; 
        } else {
            console.log(`Pagina scartata: ${page.title} (Disambigua: ${!!isDisambiguation}, Out: ${!!hasOutgoingLinks}, In: ${!!hasIncomingLinks}). Ritento...`);
            
            // Ritentiamo usando la nostra ricorsione finché abbiamo tentativi
            if (retries > 0) return getRandomPage(retries - 1);
            
            throw new Error("Nessuna delle 10 pagine casuali ha superato i controlli di validità.");
        }

    } catch (error) {
        console.error('Errore durante il recupero della pagina casuale:', error.message);
        
        // Se è un errore 429, non ha senso ritentare subito a raffica, rilanciamo l'errore.
        if (error.message.includes("Rate limit")) throw error;

        // Se è un errore di rete momentaneo, ritentiamo
        if (retries > 0) {
            console.warn(`Ritento causa errore di rete... Tentativi rimasti: ${retries - 1}`);
            return getRandomPage(retries - 1);
        }
        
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