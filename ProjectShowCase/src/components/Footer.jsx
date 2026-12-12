// Small footer strip used inside cards and panels (login, signup, curtain menu).
export default function Footer({ className, children, ...rest }) {
  return (
    <div className={className} {...rest}>
      {children}
    </div>
  );
}
