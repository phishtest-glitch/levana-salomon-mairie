/* ═══════════════════════════════════════════════════════════════
   À RÉGLER ICI, ET SEULEMENT ICI          (site : mairie)
   ═══════════════════════════════════════════════════════════════ */

/* 1) Lien du Google Sheet : colle entre les guillemets l'adresse qui
      finit par /exec (voir google-sheet.gs). Le même lien va dans les
      deux sites : les réponses se rangent dans deux onglets séparés. */
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzjCAHhjMAeAQp2d2zETQker15SLkEESiv-LpmEdx2Ww4KXFqnrNn68S_yQVhbomz2bUA/exec';

/* 2) Téléphones affichés en bas du site, un par ligne. */
const TELEPHONES = [
  ['Levana', '06 10 29 37 90'],
  ['Salomon', '07 81 35 30 01']
];

/* 3) Musique : le fichier doit être posé à côté de index.html. */
const MUSIQUE = 'musique987.mp3';

/* 4) Ne pas toucher : nom du site et date du compte à rebours (heure de Paris). */
const SITE = 'mairie';
const DATE_COMPTE = '2027-02-18T14:00:00+01:00';
