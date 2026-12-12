// Top bar shared by the public pages. Pass a logoHref for a linked logo, or
// null for the plain (non-link) logo used on the admin login.
export default function Header({ logoHref = "/projects", children }) {
  return (
    <header>
      {logoHref ? (
        <a href={logoHref} className="logo">
          <i />
          Practice School
        </a>
      ) : (
        <div className="logo">
          <i />
          <span>Practice School</span>
        </div>
      )}
      {children}
    </header>
  );
}
