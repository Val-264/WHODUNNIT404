export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_REGEX = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}$/;
export const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
 
/**
 * Validate whether a text string conforms to the email format 
*/
export const isValidEmail = (email: string): boolean => {
  return EMAIL_REGEX.test(email);
};

/**
 * Validate whether the password meets security requirements
 * (at least 8 characters, at least one uppercase, an lowercase, a number and a special character)
 */
export const isValidPassword = (password: string): boolean => {
  return PASSWORD_REGEX.test(password);
};

/**
 * Validate  whether an ID is an 24 length hexadecimal string
 */
export const isValidObjectID = (objectId: string): boolean => {
  return OBJECT_ID_REGEX.test(objectId);
};