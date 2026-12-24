export function email(to, code) {
  if (!/^[\w.%+-]+@[\w.-]+\.[a-z]{2,}$/i.test(to))
    throw Error("Instructor email is not configured");
  const query = new URLSearchParams({
    view: "cm",
    fs: "1",
    to,
    su: "Pokemon Request Change",
    body: code,
  });
  return "https://mail.google.com/mail/?" + query;
}
