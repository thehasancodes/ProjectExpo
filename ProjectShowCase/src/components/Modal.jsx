// Dialog overlay container. Visibility is controlled with the `hidden` attribute.
export default function Modal({ children, ...props }) {
  return (
    <div role="dialog" aria-modal="true" {...props}>
      {children}
    </div>
  );
}
