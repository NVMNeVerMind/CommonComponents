export type ErrorMessages = Readonly<Record<number, string>>;

export const NETWORK_ERROR = 0;

export const SESSION_EXPIRED_MESSAGE = 'Votre session a expiré. Reconnectez-vous.';
export const UNEXPECTED_ERROR_MESSAGE = 'Une erreur est survenue. Réessayez plus tard.';

const SHARED_MESSAGES: ErrorMessages = {
  [NETWORK_ERROR]: 'Connexion au serveur impossible. Vérifiez votre connexion.',
  401: SESSION_EXPIRED_MESSAGE,
  413: 'Fichier trop volumineux.',
};

const INVALID_DATA_MESSAGE = 'Les informations envoyées sont invalides.';

export const STAFF_ERROR_MESSAGES: ErrorMessages = {
  ...SHARED_MESSAGES,
  400: INVALID_DATA_MESSAGE,
  403: "Vous n'avez pas la permission d'effectuer cette action.",
  404: 'Élément introuvable.',
  409: "Cette action est impossible dans l'état actuel.",
  412: INVALID_DATA_MESSAGE,
  422: INVALID_DATA_MESSAGE,
  429: 'Trop de tentatives. Réessayez dans une minute.',
};

const IMPOSSIBLE_ACTION_MESSAGE = 'Cette action est impossible.';

export const STUDENT_ERROR_MESSAGES: ErrorMessages = {
  ...SHARED_MESSAGES,
  400: IMPOSSIBLE_ACTION_MESSAGE,
  403: IMPOSSIBLE_ACTION_MESSAGE,
  404: IMPOSSIBLE_ACTION_MESSAGE,
  409: IMPOSSIBLE_ACTION_MESSAGE,
  412: IMPOSSIBLE_ACTION_MESSAGE,
  422: IMPOSSIBLE_ACTION_MESSAGE,
  429: 'Trop de tentatives. Réessayez plus tard.',
};
