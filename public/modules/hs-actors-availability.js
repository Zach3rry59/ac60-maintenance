// La ligne donne la pose de Jo entre deux sorties. Tant qu’un trajet personnel
// reste à terminer (retour compris), aucun nouveau geste de travail ne débute.
export function joAway(s){
  return !!s.life?.jo;
}
