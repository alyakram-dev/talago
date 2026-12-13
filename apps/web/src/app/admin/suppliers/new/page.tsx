import { AdminBar } from '../../_ui';
import { SupplierForm } from './form';

export default function NewSupplierPage() {
  return (
    <div>
      <AdminBar
        title="Add supplier"
        subtitle="Create the partner record first — products and contracts come next."
      />
      <div className="p-6 lg:p-10">
        <div className="max-w-3xl rounded-2xl border border-[var(--line)] bg-white p-6 lg:p-8">
          <SupplierForm />
        </div>
      </div>
    </div>
  );
}
