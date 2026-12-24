/* ═══════════════════════════════════════════════════════════════
   RÉPONSES DES INVITÉS → GOOGLE SHEET   (un seul script pour les 2 sites)
   1. Crée un nouveau Google Sheet.
   2. Menu Extensions > Apps Script : efface tout et colle ce fichier.
   3. Déployer > Nouveau déploiement > Application Web
        Exécuter en tant que : Moi
        Qui a accès : Tout le monde
   4. Copie l'adresse qui finit par /exec et colle-la dans js/config.js
      (SCRIPT_URL) des DEUX sites.
   Les onglets « Mairie » et « Houppa et soirée » se créent tout seuls.
   ═══════════════════════════════════════════════════════════════ */
const ONGLETS = {
  mairie: { nom: 'Mairie',           titres: ['Mairie'],           cles: ['mairie'] },
  houppa: { nom: 'Houppa et soirée', titres: ['Houppa', 'Soirée'], cles: ['houppa', 'soiree'] }
};

function doPost(e) {
  const verrou = LockService.getScriptLock();
  try {
    verrou.waitLock(20000);
    const d = JSON.parse(e.postData.contents);
    const o = ONGLETS[d.site];
    if (!o) throw new Error('Site inconnu');
    const classeur = SpreadsheetApp.getActiveSpreadsheet();
    const feuille = classeur.getSheetByName(o.nom) || classeur.insertSheet(o.nom);
    if (feuille.getLastRow() === 0) {
      const titres = ['Date', 'Nom', 'Prénom'].concat(o.titres, ['Message']);
      feuille.appendRow(titres);
      feuille.getRange(1, 1, 1, titres.length).setFontWeight('bold').setBackground('#efe6da');
      feuille.setFrozenRows(1);
    }
    // Un texte qui commence par = + - @ ne doit pas être lu comme une formule
    const texte = v => { const s = String(v || '').slice(0, 2000); return /^[=+\-@]/.test(s) ? "'" + s : s; };
    const nombre = v => Math.max(0, Math.min(20, parseInt(v, 10) || 0));
    feuille.appendRow([new Date(), texte(d.nom), texte(d.prenom)].concat(o.cles.map(k => nombre(d[k])), [texte(d.message)]));
    return reponse({ status: 'ok' });
  } catch (err) {
    return reponse({ status: 'erreur', detail: String(err) });
  } finally {
    verrou.releaseLock();
  }
}
function doGet() { return reponse({ status: 'ok' }); }
function reponse(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
