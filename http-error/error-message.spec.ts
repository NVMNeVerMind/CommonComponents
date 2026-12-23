import {isWrongCredentials, pickErrorMessage, readErrorBody} from './error-message';
import {
  NETWORK_ERROR,
  SESSION_EXPIRED_MESSAGE,
  STAFF_ERROR_MESSAGES,
  STUDENT_ERROR_MESSAGES,
  UNEXPECTED_ERROR_MESSAGE,
} from './error-messages';

const ACTION = "L'examen n'a pas été enregistré.";
const NETWORK = 'Connexion au serveur impossible. Vérifiez votre connexion.';

describe('pickErrorMessage', () => {
  const pick = (status: number | undefined, body: unknown, action = '') =>
    pickErrorMessage(status, body, action, STAFF_ERROR_MESSAGES);

  it('prefers the API message over the action text', () => {
    expect(pick(409, {statusCode: 409, message: 'Le code est déjà utilisé'}, ACTION)).toBe('Le code est déjà utilisé');
  });

  it('uses the action text when the API gives no message', () => {
    expect(pick(500, {statusCode: 500}, ACTION)).toBe(ACTION);
    expect(pick(400, {statusCode: 400, message: ' '}, ACTION)).toBe(ACTION);
  });

  it('uses the text of the code when there is no other message', () => {
    expect(pick(404, {statusCode: 404})).toBe('Élément introuvable.');
    expect(pick(403, null)).toBe("Vous n'avez pas la permission d'effectuer cette action.");
  });

  it('uses the network text when the server does not answer', () => {
    expect(pick(NETWORK_ERROR, new ProgressEvent('error'))).toBe(NETWORK);
    expect(pick(NETWORK_ERROR, new ErrorEvent('error', {message: 'Failed to fetch'}))).toBe(NETWORK);
  });

  it('never returns an empty message', () => {
    for (const body of [null, undefined, '', '<html>Bad Gateway</html>', {error: new SyntaxError('Unexpected token'), text: '<html>'}]) {
      expect(pick(502, body)).toBe(UNEXPECTED_ERROR_MESSAGE);
    }
    expect(pick(undefined, undefined)).toBe(UNEXPECTED_ERROR_MESSAGE);
  });

  it('does not tell students why an action is refused', () => {
    for (const status of [400, 403, 404, 409, 412, 422]) {
      expect(pickErrorMessage(status, {statusCode: status}, '', STUDENT_ERROR_MESSAGES)).toBe('Cette action est impossible.');
    }
  });
});

describe('isWrongCredentials', () => {
  const unauthorized = (message?: string) => ({status: 401, error: {statusCode: 401, message}});

  it('tells wrong credentials from an expired session', () => {
    expect(isWrongCredentials(unauthorized('Identifiants incorrects'))).toBeTrue();
    expect(isWrongCredentials(unauthorized(SESSION_EXPIRED_MESSAGE))).toBeFalse();
    expect(isWrongCredentials(unauthorized())).toBeFalse();
    expect(isWrongCredentials({status: 400, error: {message: 'Mot de passe trop court'}})).toBeFalse();
  });
});

describe('readErrorBody', () => {
  it('parses the JSON error of a failed download', done => {
    readErrorBody({error: new Blob(['{"message":"Examen introuvable"}'])}, body => {
      expect(body).toEqual({message: 'Examen introuvable'});
      done();
    });
  });

  it('ignores an HTML error of a failed download', done => {
    readErrorBody({error: new Blob(['<html></html>'])}, body => {
      expect(body).toBeNull();
      done();
    });
  });

  it('passes any other body through', () => {
    const next = jasmine.createSpy();
    readErrorBody({error: {statusCode: 404}}, next);
    expect(next).toHaveBeenCalledOnceWith({statusCode: 404});
  });
});
