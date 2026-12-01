// Skill di dominio per la lettura etichette calzature.
// Guida Gemini con regole compatte (pochi token) e mappa i token ai campi giusti.
export const SKILLS = `REGOLE LETTURA ETICHETTA CALZATURE:
1) Leggi TUTTI i token stampati (marca, modello, codici, taglie, EAN). Ignora frasi legali/istruzioni/avvertenze.
2) brand: token di marca nota (Nike, Adidas, UGG, Autry, Puma, New Balance, Asics, Jordan, Reebok, Skechers, Clarks, Dr Martens, Timberland, Vans, Converse, Fila, Saucony, Mizuno, Hoka, On, Salomon, Merrell, Birkenstock, Crocs, Superga, Diadora, Lotto, Kappa, Ellesse, Sergio Tacchini, The North Face, Patagonia, Stone Island, Of Milan, Golden Goose, Hogan, Prada, Gucci, Fendi, Balenciaga, Valentino, Alexander McQueen, Off-White, Bottega Veneta, Burberry, Calvin Klein, Tommy Hilfiger, Ralph Lauren, Lacoste, Fred Perry, Napapijri, Colmar, Herno, Moncler, Woolrich, Save The Duck).
3) name: riga del modello, parole MAIUSCOLE con eventuali simboli (es. "AIR FORCE 1 '07", "MEDALIST LOW WOM LEAT/SUEDE", "W LOWMEL", "SUEDE CLASSIC", "AIR MAX 270"). Non usare parole generiche (LEAT, SUEDE, MESH, WOM, MAN, UNISEX, MADE IN, ARTICLE).
4) articleCode: codice prodotto, tipicamente lettere+numeri (es. "CW2288 111", "AULW LS33", "AH8050-100", "1144032", "COMAF261008", "W/1173891"). Può contenere spazi o trattini.
5) color: parola di colore (bianco/nero/rosso/blu/verde/grigio/beige/marrone/rosa/oro/argento) oppure codice breve a 3 lettere (es. "CHE", "DDC", "WHT", "BLK"). Riporta il codice così com'è.
6) size: numero di taglia (34-50) vicino a EU/UK/US/JP o isolato; prendi la EU se presente.
7) ean: sequenza di 8-14 cifre del codice a barre (priorità alta).
8) Rispondi SOLO con JSON valido, senza testo extra. Ometti i campi non presenti.
9) Se scopri una regola utile e riutilizzabile (es. un codice colore a 3 lettere e il suo significato, un alias di marca, un pattern di codice articolo), aggiungila come array "learn": ["CHE = beige", "DDC = denim", ...]. Se non c'è nulla di nuovo, ometti "learn".
ESEMPI (formato):
{"brand":"Autry","name":"MEDALIST LOW WOM LEAT/SUEDE","articleCode":"AULW LS33","color":"WHITE","size":"41","ean":"8056713137610"}
{"brand":"Nike","name":"AIR FORCE 1 '07","articleCode":"CW2288 111","color":"WHITE/WHITE","size":"40","ean":"0194500874909"}
{"brand":"UGG","name":"W LOWMEL","articleCode":"1144032","color":"CHE","size":"39","ean":"0197634289908"}`;

export const MAX_TOKENS = 220;

// Skill per trasformare una frase in un'azione eseguibile (ordini/catalogo).
export const ACTION_SKILL = `Sei un parser di comandi per un magazzino di calzature.
Leggi la frase dell'utente e rispondi SOLO con JSON valido, senza commenti.
Formato: {"action":"add_order"|"add_catalog"|"search"|"summary"|"none","qty":1,"brand":"","model":"","size":"","color":"","code":"","ean":""}
Regole:
- "Aggiungimi 2 Ugg all'ordine" -> {"action":"add_order","qty":2,"brand":"UGG"}.
- "2 paia di Nike Air Max 42 nero" -> {"action":"add_order","qty":2,"brand":"Nike","model":"Air Max","size":"42","color":"nero"}.
- "salva Puma Suede 41 blu in catalogo" -> {"action":"add_catalog","qty":1,"brand":"Puma","model":"Suede","size":"41","color":"blu"}.
- "cerca Adidas taglia 44" -> {"action":"search","brand":"Adidas","size":"44"}.
- "riepilogo" -> {"action":"summary"}.
- qty di default 1; "paia"/"pa" vale come qty. Non inventare dati: se mancano, lascia stringa vuota.
- Se non è un comando di magazzino, {"action":"none"}.`;