import { useEffect, useMemo, useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import FilterBar from '../components/FilterBar.jsx';
import LotTable from '../components/LotTable.jsx';
import Modal from '../components/Modal.jsx';
import { createLot as createLotApi, deleteLot as deleteLotApi, getLots, updateLot as updateLotApi } from '../api/api.js';
import { countries } from '../data/mockData.js';

const statuses = ['Tous statuts', 'Conforme', 'Alerte', 'Périmé', 'Expédié'];
const emptyLot = {
  id: '',
  country: 'Brésil',
  quantityKg: '',
  farm: '',
  warehouse: '',
  storageDate: '',
  quality: ''
};

export default function Stocks() {
  const [lots, setLots] = useState([]);
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState('Tous');
  const [status, setStatus] = useState('Tous statuts');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newLot, setNewLot] = useState(emptyLot);
  const [notification, setNotification] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const [editingLot, setEditingLot] = useState(null);
  const [editForm, setEditForm] = useState(emptyLot);

  const [lotToDelete, setLotToDelete] = useState(null);

  const loadLots = async () => {
    try {
      setIsLoading(true);
      const response = await getLots();
      setLots(response.data.data ?? []);
    } catch {
      setNotification('Impossible de charger les lots depuis PostgreSQL.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLots();
  }, []);

  const filteredLots = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return lots.filter((lot) => {
      const matchesCountry = country === 'Tous' || lot.country === country;
      const matchesStatus = status === 'Tous statuts' || lot.status === status;
      const searchable = `${lot.id} ${lot.country} ${lot.farm} ${lot.warehouse} ${lot.status} ${lot.quality}`.toLowerCase();
      return matchesCountry && matchesStatus && searchable.includes(normalizedQuery);
    });
  }, [country, lots, query, status]);

  const createLot = async (event) => {
    event.preventDefault();
    const lotPayload = {
      ...newLot,
      id: newLot.id.trim(),
      farm: newLot.farm.trim(),
      warehouse: newLot.warehouse.trim(),
      quality: newLot.quality.trim(),
      quantityKg: Number(newLot.quantityKg)
    };

    try {
      const response = await createLotApi(lotPayload);
      const createdLot = response.data.data;
      setLots((currentLots) => [...currentLots, createdLot]);
      setIsModalOpen(false);
      setNewLot(emptyLot);
      setNotification(`Lot ${createdLot.id} créé avec succès dans PostgreSQL.`);
    } catch (error) {
      setNotification(error.response?.data?.message ?? 'Impossible de créer le lot dans PostgreSQL.');
    }
  };

  const openEditModal = (lot) => {
    setEditingLot(lot);
    setEditForm({
      id: lot.id,
      country: lot.country,
      quantityKg: lot.quantityKg,
      farm: lot.farm,
      warehouse: lot.warehouse,
      storageDate: lot.storageDate,
      quality: lot.quality
    });
  };

  const submitEdit = async (event) => {
    event.preventDefault();
    const payload = {
      farm: editForm.farm.trim(),
      warehouse: editForm.warehouse.trim(),
      storageDate: editForm.storageDate,
      quality: editForm.quality.trim(),
      quantityKg: Number(editForm.quantityKg)
    };

    try {
      const response = await updateLotApi(editingLot.id, payload);
      const updatedLot = response.data.data;
      setLots((currentLots) =>
        currentLots.map((lot) => (lot.id === editingLot.id ? updatedLot : lot))
      );
      setNotification(`Lot ${editingLot.id} modifié avec succès.`);
      setEditingLot(null);
    } catch (error) {
      setNotification(error.response?.data?.message ?? 'Impossible de modifier le lot.');
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteLotApi(lotToDelete.id);
      setLots((currentLots) => currentLots.filter((lot) => lot.id !== lotToDelete.id));
      setNotification(`Lot ${lotToDelete.id} supprimé avec succès.`);
      setLotToDelete(null);
    } catch (error) {
      setNotification(error.response?.data?.message ?? 'Impossible de supprimer le lot.');
      setLotToDelete(null);
    }
  };

  // ⭐ Export PDF des stocks filtrés par pays
  const exportPdf = () => {
    if (country === 'Tous') {
      setNotification("Sélectionnez un pays dans le filtre avant d'exporter le PDF.");
      return;
    }

    const lotsForExport = lots.filter((lot) => lot.country === country);

    if (lotsForExport.length === 0) {
      setNotification(`Aucun lot trouvé pour ${country}.`);
      return;
    }

    const doc = new jsPDF();
    const now = new Date().toLocaleString('fr-FR');

    doc.setFontSize(18);
    doc.text('FutureKawa — Rapport des Stocks', 14, 18);

    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Pays : ${country}`, 14, 27);
    doc.text(`Généré le : ${now}`, 14, 33);
    doc.text(`Nombre de lots : ${lotsForExport.length}`, 14, 39);

    const totalKg = lotsForExport.reduce((sum, lot) => sum + (lot.quantityKg || 0), 0);
    doc.text(`Quantité totale : ${totalKg.toLocaleString('fr-FR')} kg`, 14, 45);

    autoTable(doc, {
      startY: 52,
      head: [['ID Lot', 'Exploitation', 'Entrepôt', 'Date stockage', 'Statut', 'Qualité', 'Qté (kg)']],
      body: lotsForExport.map((lot) => [
        lot.id,
        lot.farm,
        lot.warehouse,
        lot.storageDate,
        lot.status,
        lot.quality,
        lot.quantityKg.toLocaleString('fr-FR')
      ]),
      headStyles: { fillColor: [36, 73, 47] },
      styles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [245, 247, 244] }
    });

    const fileName = `FutureKawa_Stocks_${country}_${new Date().toISOString().slice(0, 10)}.pdf`;
    doc.save(fileName);
    setNotification(`Rapport PDF généré pour ${country}.`);
  };

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Stocks centralisés</p>
          <h2>Gestion des Stocks</h2>
          <p className="muted">Dernière actualisation: {new Date().toLocaleString('fr-FR')}</p>
        </div>
        <div className="button-row">
          <button className="secondary-button" type="button" onClick={exportPdf}>
            📄 Exporter en PDF
          </button>
          <button className="primary-button" type="button" onClick={() => setIsModalOpen(true)}>
            + Nouveau lot
          </button>
        </div>
      </div>

      {notification && <div className="toast">{notification}</div>}

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>{isLoading ? 'Chargement...' : `${filteredLots.length} lots en stock`}</h3>
            <p>Tri FIFO automatique: les lots les plus anciens sont prioritaires.</p>
          </div>
        </div>
        <FilterBar>
          <select value={country} onChange={(event) => setCountry(event.target.value)}>
            <option>Tous</option>
            {countries.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            {statuses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <input
            type="search"
            placeholder="Rechercher un lot, une exploitation, un entrepôt..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </FilterBar>
        <LotTable
          lots={filteredLots}
          showAction
          onEdit={openEditModal}
          onDelete={(lot) => setLotToDelete(lot)}
        />
      </section>

      {isModalOpen && (
        <Modal title="Nouveau lot" onClose={() => setIsModalOpen(false)}>
          <form className="modal-form" onSubmit={createLot}>
            <label>
              ID Lot
              <input
                required
                placeholder="ex: FK-BR-006"
                value={newLot.id}
                onChange={(event) => setNewLot((current) => ({ ...current, id: event.target.value }))}
              />
            </label>
            <label>
              Pays
              <select value={newLot.country} onChange={(event) => setNewLot((current) => ({ ...current, country: event.target.value }))}>
                {countries.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              Quantité (kg)
              <input
                required
                min="1"
                type="number"
                value={newLot.quantityKg}
                onChange={(event) => setNewLot((current) => ({ ...current, quantityKg: event.target.value }))}
              />
            </label>
            <label>
              Exploitation
              <input
                required
                placeholder="ex: Fazenda Aurora"
                value={newLot.farm}
                onChange={(event) => setNewLot((current) => ({ ...current, farm: event.target.value }))}
              />
            </label>
            <label>
              Entrepôt
              <input
                required
                placeholder="ex: Entrepôt Sao Paulo"
                value={newLot.warehouse}
                onChange={(event) => setNewLot((current) => ({ ...current, warehouse: event.target.value }))}
              />
            </label>
            <label>
              Date de stockage
              <input
                required
                type="date"
                value={newLot.storageDate}
                onChange={(event) => setNewLot((current) => ({ ...current, storageDate: event.target.value }))}
              />
            </label>
            <label>
              Qualité
              <input
                required
                placeholder="ex: Arabica AA"
                value={newLot.quality}
                onChange={(event) => setNewLot((current) => ({ ...current, quality: event.target.value }))}
              />
            </label>
            <div className="modal-actions">
              <button className="ghost-button" type="button" onClick={() => setIsModalOpen(false)}>
                Annuler
              </button>
              <button className="primary-button" type="submit">
                Créer le lot
              </button>
            </div>
          </form>
        </Modal>
      )}

      {editingLot && (
        <Modal title={`Modifier le lot ${editingLot.id}`} onClose={() => setEditingLot(null)}>
          <form className="modal-form" onSubmit={submitEdit}>
            <label>
              ID Lot
              <input value={editForm.id} disabled />
            </label>
            <label>
              Pays
              <input value={editForm.country} disabled />
            </label>
            <label>
              Quantité (kg)
              <input
                required
                min="0"
                type="number"
                value={editForm.quantityKg}
                onChange={(event) => setEditForm((current) => ({ ...current, quantityKg: event.target.value }))}
              />
            </label>
            <label>
              Exploitation
              <input
                required
                value={editForm.farm}
                onChange={(event) => setEditForm((current) => ({ ...current, farm: event.target.value }))}
              />
            </label>
            <label>
              Entrepôt
              <input
                required
                value={editForm.warehouse}
                onChange={(event) => setEditForm((current) => ({ ...current, warehouse: event.target.value }))}
              />
            </label>
            <label>
              Date de stockage
              <input
                required
                type="date"
                value={editForm.storageDate}
                onChange={(event) => setEditForm((current) => ({ ...current, storageDate: event.target.value }))}
              />
            </label>
            <label>
              Qualité
              <input
                required
                value={editForm.quality}
                onChange={(event) => setEditForm((current) => ({ ...current, quality: event.target.value }))}
              />
            </label>
            <div className="modal-actions">
              <button className="ghost-button" type="button" onClick={() => setEditingLot(null)}>
                Annuler
              </button>
              <button className="primary-button" type="submit">
                Enregistrer les modifications
              </button>
            </div>
          </form>
        </Modal>
      )}

      {lotToDelete && (
        <Modal title="Confirmer la suppression" onClose={() => setLotToDelete(null)}>
          <p>
            Êtes-vous sûr de vouloir supprimer le lot <strong>{lotToDelete.id}</strong> ({lotToDelete.warehouse}) ?
            Cette action est irréversible.
          </p>
          <div className="modal-actions">
            <button className="ghost-button" type="button" onClick={() => setLotToDelete(null)}>
              Annuler
            </button>
            <button className="primary-button row-icon-button-danger" type="button" onClick={confirmDelete}>
              Supprimer définitivement
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}