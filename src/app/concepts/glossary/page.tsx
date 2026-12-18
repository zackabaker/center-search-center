import { permanentRedirect } from 'next/navigation';

export default function GlossaryRedirect() {
  permanentRedirect('/concepts');
}
