// Small footer strip used inside cards, sign-in panels, and the curtain menu.
export default function Footer({ className, children, ...rest }) {
  return (
    <div className={className} {...rest}>
      {children}
    </div>
  );
}
