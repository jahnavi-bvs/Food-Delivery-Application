import { useState } from "react";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { addressService } from "../services";
import { useAsync } from "../hooks/useAsync";
import { useToast } from "../context/ToastContext";
import AddressForm from "../components/AddressForm";
import { BackLink, ConfirmDialog, EmptyState, ErrorState, Modal, PageLoader } from "../components/ui";
import { formatAddress } from "../utils/format";

export default function Addresses() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync(() => addressService.mine(), []);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const addresses = data || [];

  async function save(payload) {
    try {
      if (editing === "new") {
        const created = await addressService.create(payload);
        setData([...addresses, created]);
        toast.success("Address added");
      } else {
        const updated = await addressService.update(editing.id, payload);
        setData(addresses.map((a) => (a.id === updated.id ? updated : a)));
        toast.success("Address updated");
      }
      setEditing(null);
    } catch (err) {
      toast.error(err.message);
      throw err;
    }
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await addressService.remove(deleting.id);
      setData(addresses.filter((a) => a.id !== deleting.id));
      toast.success("Address deleted");
      setDeleting(null);
    } catch (err) {
      toast.error(err.message);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <PageLoader label="Loading addresses..." />;
  if (error) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>;

  return (
    <div className="container page narrow">
      <BackLink to="/account">Account</BackLink>
      <div className="page-title-row">
        <div><p className="kicker">Saved places</p><h1>Delivery addresses</h1></div>
        <button className="btn btn-primary" onClick={() => setEditing("new")}><Plus size={17} /> Add address</button>
      </div>

      {addresses.length ? (
        <div className="address-list">
          {addresses.map((a) => (
            <div key={a.id} className="card address-card">
              <div className="address-icon"><MapPin size={20} /></div>
              <div className="address-body">
                <b>{a.houseNumber}, {a.street}</b>
                <p className="muted">{formatAddress({ ...a, houseNumber: null, street: null })}</p>
              </div>
              <div className="address-actions">
                <button className="btn btn-ghost btn-sm" onClick={() => setEditing(a)}><Pencil size={15} /> Edit</button>
                <button className="btn btn-ghost btn-sm text-danger" onClick={() => setDeleting(a)}><Trash2 size={15} /> Delete</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={<MapPin size={32} />} title="No saved addresses" text="Add an address to speed up checkout." action={<button className="btn btn-primary" onClick={() => setEditing("new")}>Add address</button>} />
      )}

      {editing && (
        <Modal title={editing === "new" ? "Add address" : "Edit address"} onClose={() => setEditing(null)}>
          <AddressForm initial={editing === "new" ? null : editing} onSubmit={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete this address?"
          message={`${deleting.houseNumber}, ${deleting.street} will be removed. Addresses used by past orders can't be deleted.`}
          busy={busy}
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
