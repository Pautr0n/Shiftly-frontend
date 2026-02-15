import type { ReactElement } from 'react';

export function ForbiddenPage(): ReactElement {
  return (
    <div>
      <h1>Forbidden</h1>
      <p>You do not have permission to access this page.</p>
    </div>
  );
}
