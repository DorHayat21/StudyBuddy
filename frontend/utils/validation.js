const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

export const validateEmail = (email) => {
  if (!email || !email.trim()) {
    return 'יש להזין כתובת אימייל';
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    return 'כתובת אימייל לא תקינה';
  }
  return '';
};

export const validatePassword = (password, minLength = 6) => {
  if (!password) {
    return 'יש להזין סיסמה';
  }
  if (password.length < minLength) {
    return `הסיסמה חייבת להכיל לפחות ${minLength} תווים`;
  }
  return '';
};

export const validateName = (name) => {
  if (!name || !name.trim()) {
    return 'יש להזין שם מלא';
  }
  if (name.trim().length < 2) {
    return 'השם חייב להכיל לפחות 2 תווים';
  }
  return '';
};

export const validateLoginForm = ({ email, password }) => {
  const errors = {};
  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);

  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;

  return errors;
};

export const validateRegisterForm = ({ name, email, password }) => {
  const errors = {};
  const nameError = validateName(name);
  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);

  if (nameError) errors.name = nameError;
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;

  return errors;
};

export const POST_TYPE_LABELS = {
  question: 'שאלה',
  summary: 'סיכום',
  exam_prep: 'הכנה למבחן',
};

export const validatePostForm = ({ title, content, type }) => {
  const errors = {};
  if (!title?.trim()) errors.title = 'יש להזין כותרת';
  if (!content?.trim()) errors.content = 'יש להזין תוכן';
  if (!type || !['question', 'summary', 'exam_prep'].includes(type)) {
    errors.type = 'יש לבחור סוג פוסט';
  }
  return errors;
};

export const validateGroupForm = ({ name, category }) => {
  const errors = {};
  if (!name?.trim()) errors.name = 'יש להזין שם קבוצה';
  if (!category?.trim()) errors.category = 'יש להזין קטגוריה';
  return errors;
};
