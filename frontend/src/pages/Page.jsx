import { useDialog } from '../components/DialogProvider';

export default function Page({ title }) {
  const { confirm, notify } = useDialog();
  return (
    <div>
      <h2>{title}</h2>
      <p>Coming soon.</p>
    </div>
  );
}