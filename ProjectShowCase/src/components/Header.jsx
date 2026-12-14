// Top bar shared by the public pages. Pass a logoHref for a linked logo, or
// null for the plain (non-link) logo used on the admin login.
export default function Header({
  logoHref = "/projects",
  children,
  className = "",
  logoClassName = "",
  markClassName = "",
}) {
  const logoClasses = ["logo", logoClassName].filter(Boolean).join(" ");

  return (
    <header className={className}>
      {logoHref ? (
        <a href={logoHref} className={logoClasses}>
          <i className={markClassName} />
          Practice School
        </a>
      ) : (
        <div className={logoClasses}>
          <i className={markClassName} />
          <span>Practice School</span>
        </div>
      )}
      {children}
    </header>
  );
}
