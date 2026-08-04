'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import { SetupWizard } from '@/components/admin/setup-wizard';
import { useAdminConfig } from '@/components/admin/use-admin-config';

export default function AdminSetupPage() {
  const { config, error, saveSettings } = useAdminConfig();

  return (
    <AdminShell
      title="Set up your store"
      description="Five questions, then you have a store that's yours. Everything here is also in the full studio — this is just the short path through it."
      writable={config?.meta.writable}
    >
      {error && <p className="rounded-xl bg-sale/10 px-4 py-3 text-sm text-sale">{error}</p>}
      {!config && !error && (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="skeleton h-56 rounded-card" />
          ))}
        </div>
      )}
      {config && <SetupWizard config={config} onSave={saveSettings} />}
    </AdminShell>
  );
}
