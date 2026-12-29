
import { useMemo, useState, type FormEvent } from "react";
import {
  Search,
  Plus,
  Building2,
  MapPin,
  BedDouble,
  Bath,
  Maximize2,
  Users,
  Eye,
  Trash2,
  Filter,
  X,
  CheckCircle2,
  UserRound,
  Phone,
  Image,
  ArrowUpRight,
  Wallet,
} from "lucide-react";

type PropertyType =
  | "Studio"
  | "Appartement"
  | "Chambre"
  | "Maison"
  | "Villa"
  | "Duplex"
  | "Bureau"
  | "Boutique"
  | "Immeuble"
  | "Terrain";

type PropertyStatus =
  | "Libre"
  | "Occupé"
  | "Réservé"
  | "En construction"
  | "Indisponible";

type TransactionType = "Location" | "Vente";

type Property = {
  id: string;
  title: string;
  type: PropertyType;
  transaction: TransactionType;
  status: PropertyStatus;
  furnished: boolean;
  city: string;
  district: string;
  address: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  surface: number;
  bailleur: string;
  phone: string;
  agent: string;
  description: string;
  images: number;
  published: boolean;
  interestedClients: number;
  visits: number;
  createdAt: string;
};

type Prospect = {
  id: string;
  name: string;
  phone: string;
  budget: number;
  propertyType: string;
  location: string;
  status: string;
};

const initialProperties: Property[] = [
  {
    id: "IMO-001",
    title: "Studio moderne avec balcon",
    type: "Studio",
    transaction: "Location",
    status: "Libre",
    furnished: false,
    city: "Yaoundé",
    district: "Odza",
    address: "Odza, entrée lycée",
    price: 85000,
    bedrooms: 1,
    bathrooms: 1,
    surface: 35,
    bailleur: "Jean-Pierre Mvondo",
    phone: "6XX XXX XXX",
    agent: "Moïse",
    description: "Studio moderne, cuisine interne et balcon.",
    images: 5,
    published: true,
    interestedClients: 12,
    visits: 4,
    createdAt: "2026-12-05",
  },
  {
    id: "IMO-002",
    title: "Appartement 2 chambres",
    type: "Appartement",
    transaction: "Location",
    status: "Libre",
    furnished: false,
    city: "Yaoundé",
    district: "Bastos",
    address: "Bastos, derrière ambassade",
    price: 250000,
    bedrooms: 2,
    bathrooms: 2,
    surface: 95,
    bailleur: "Pauline Tchoumi",
    phone: "6XX XXX XXX",
    agent: "Amina",
    description: "Appartement spacieux avec parking et gardiennage.",
    images: 8,
    published: true,
    interestedClients: 8,
    visits: 3,
    createdAt: "2026-12-07",
  },
  {
    id: "IMO-003",
    title: "Villa moderne avec piscine",
    type: "Villa",
    transaction: "Location",
    status: "Occupé",
    furnished: true,
    city: "Douala",
    district: "Bonamoussadi",
    address: "Bonamoussadi, Denver",
    price: 650000,
    bedrooms: 4,
    bathrooms: 3,
    surface: 280,
    bailleur: "Cabinet Immo Plus",
    phone: "6XX XXX XXX",
    agent: "Patrick",
    description: "Villa meublée avec piscine et jardin.",
    images: 12,
    published: true,
    interestedClients: 5,
    visits: 7,
    createdAt: "2026-11-29",
  },
  {
    id: "IMO-004",
    title: "Terrain titré de 500 m²",
    type: "Terrain",
    transaction: "Vente",
    status: "Libre",
    furnished: false,
    city: "Yaoundé",
    district: "Nkolbisson",
    address: "Nkolbisson, axe principal",
    price: 12000000,
    bedrooms: 0,
    bathrooms: 0,
    surface: 500,
    bailleur: "Samuel Ngono",
    phone: "6XX XXX XXX",
    agent: "Moïse",
    description: "Terrain accessible avec documents fonciers à vérifier.",
    images: 4,
    published: true,
    interestedClients: 3,
    visits: 2,
    createdAt: "2026-12-01",
  },
  {
    id: "IMO-005",
    title: "Bureau professionnel",
    type: "Bureau",
    transaction: "Location",
    status: "Réservé",
    furnished: false,
    city: "Douala",
    district: "Akwa",
    address: "Akwa, boulevard de la Liberté",
    price: 180000,
    bedrooms: 0,
    bathrooms: 1,
    surface: 65,
    bailleur: "Agence Horizon",
    phone: "6XX XXX XXX",
    agent: "Amina",
    description: "Espace professionnel accessible et sécurisé.",
    images: 6,
    published: true,
    interestedClients: 6,
    visits: 5,
    createdAt: "2026-12-09",
  },
  {
    id: "IMO-006",
    title: "Chambre moderne avec douche",
    type: "Chambre",
    transaction: "Location",
    status: "Libre",
    furnished: false,
    city: "Yaoundé",
    district: "Mvan",
    address: "Mvan, proche carrefour",
    price: 45000,
    bedrooms: 1,
    bathrooms: 1,
    surface: 20,
    bailleur: "Estelle Mbarga",
    phone: "6XX XXX XXX",
    agent: "Patrick",
    description: "Chambre propre avec douche interne.",
    images: 4,
    published: false,
    interestedClients: 0,
    visits: 0,
    createdAt: "2026-12-12",
  },
];

const demoProspects: Prospect[] = [
  {
    id: "P-001",
    name: "Estelle Mbarga",
    phone: "6XX XXX XXX",
    budget: 100000,
    propertyType: "Studio",
    location: "Odza",
    status: "Recherche active",
  },
  {
    id: "P-002",
    name: "Daniel Fouda",
    phone: "6XX XXX XXX",
    budget: 280000,
    propertyType: "Appartement",
    location: "Bastos",
    status: "Visite demandée",
  },
  {
    id: "P-003",
    name: "Carine Talla",
    phone: "6XX XXX XXX",
    budget: 90000,
    propertyType: "Studio",
    location: "Yaoundé",
    status: "Recherche active",
  },
  {
    id: "P-004",
    name: "Marc Essomba",
    phone: "6XX XXX XXX",
    budget: 200000,
    propertyType: "Bureau",
    location: "Douala",
    status: "À contacter",
  },
];

const statusStyles: Record<PropertyStatus, string> = {
  Libre: "bg-success/10 text-success",
  Occupé: "bg-surface text-text-secondary",
  Réservé: "bg-warning/10 text-warning",
  "En construction": "bg-primary/10 text-primary",
  Indisponible: "bg-surface text-text-tertiary",
};

const propertyTypes: PropertyType[] = [
  "Studio",
  "Appartement",
  "Chambre",
  "Maison",
  "Villa",
  "Duplex",
  "Bureau",
  "Boutique",
  "Immeuble",
  "Terrain",
];

function formatPrice(price: number, transaction: TransactionType) {
  return `${new Intl.NumberFormat("fr-FR").format(price)} FCFA${
    transaction === "Location" ? " / mois" : ""
  }`;
}

export default function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>(initialProperties);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [transactionFilter, setTransactionFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    initialProperties[0]
  );
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<"details" | "clients">("details");

  const [form, setForm] = useState({
    title: "",
    type: "Studio" as PropertyType,
    transaction: "Location" as TransactionType,
    city: "Yaoundé",
    district: "",
    price: "",
    surface: "",
    bedrooms: "1",
    bathrooms: "1",
    bailleur: "",
    phone: "",
    agent: "Moïse",
    furnished: false,
    description: "",
  });

  const filteredProperties = useMemo(() => {
    return properties.filter((property) => {
      const query = search.toLowerCase();

      const matchesSearch =
        property.title.toLowerCase().includes(query) ||
        property.bailleur.toLowerCase().includes(query) ||
        property.district.toLowerCase().includes(query) ||
        property.id.toLowerCase().includes(query);

      return (
        matchesSearch &&
        (typeFilter === "all" || property.type === typeFilter) &&
        (statusFilter === "all" || property.status === statusFilter) &&
        (transactionFilter === "all" ||
          property.transaction === transactionFilter) &&
        (cityFilter === "all" || property.city === cityFilter)
      );
    });
  }, [
    properties,
    search,
    typeFilter,
    statusFilter,
    transactionFilter,
    cityFilter,
  ]);

  const stats = useMemo(
    () => ({
      total: properties.length,
      available: properties.filter((p) => p.status === "Libre").length,
      published: properties.filter((p) => p.published).length,
      clients: properties.reduce((sum, p) => sum + p.interestedClients, 0),
    }),
    [properties]
  );

  const matchingProspects = selectedProperty
    ? demoProspects.filter((prospect) => {
        const sameType =
          prospect.propertyType === selectedProperty.type ||
          selectedProperty.type === "Maison" ||
          selectedProperty.type === "Duplex";

        const priceMatches =
          prospect.budget >= selectedProperty.price * 0.8;

        const sameLocation =
          prospect.location.toLowerCase() ===
            selectedProperty.district.toLowerCase() ||
          prospect.location.toLowerCase() ===
            selectedProperty.city.toLowerCase();

        return (
          selectedProperty.transaction === "Location" &&
          selectedProperty.status === "Libre" &&
          sameType &&
          priceMatches &&
          sameLocation
        );
      })
    : [];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const newProperty: Property = {
      id: `IMO-${String(properties.length + 1).padStart(3, "0")}`,
      title: form.title,
      type: form.type,
      transaction: form.transaction,
      status: "Libre",
      furnished: form.furnished,
      city: form.city,
      district: form.district,
      address: `${form.district}, ${form.city}`,
      price: Number(form.price),
      bedrooms: Number(form.bedrooms),
      bathrooms: Number(form.bathrooms),
      surface: Number(form.surface),
      bailleur: form.bailleur,
      phone: form.phone,
      agent: form.agent,
      description: form.description,
      images: 0,
      published: false,
      interestedClients: 0,
      visits: 0,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setProperties((previous) => [newProperty, ...previous]);
    setSelectedProperty(newProperty);
    setShowModal(false);
    setActiveTab("details");

    setForm({
      title: "",
      type: "Studio",
      transaction: "Location",
      city: "Yaoundé",
      district: "",
      price: "",
      surface: "",
      bedrooms: "1",
      bathrooms: "1",
      bailleur: "",
      phone: "",
      agent: "Moïse",
      furnished: false,
      description: "",
    });
  }

  function updatePropertyStatus(
    id: string,
    status: PropertyStatus
  ) {
    setProperties((previous) =>
      previous.map((property) =>
        property.id === id ? { ...property, status } : property
      )
    );

    setSelectedProperty((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    );
  }

  function togglePublication(property: Property) {
    const updated = {
      ...property,
      published: !property.published,
    };

    setProperties((previous) =>
      previous.map((item) => item.id === property.id ? updated : item)
    );
    setSelectedProperty(updated);
  }

  function deleteProperty(property: Property) {
    const confirmed = window.confirm(
      `Supprimer le bien « ${property.title} » ?`
    );

    if (!confirmed) return;

    setProperties((previous) =>
      previous.filter((item) => item.id !== property.id)
    );

    if (selectedProperty?.id === property.id) {
      setSelectedProperty(null);
    }
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-sm text-text-secondary mb-2">
            CRM / Gestion immobilière / Biens immobiliers
          </p>
          <h1 className="text-2xl font-bold text-text-title">
            Biens immobiliers
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Gérez votre portefeuille immobilier et identifiez les clients
            potentiels pour chaque bien.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-medium hover:opacity-90"
        >
          <Plus size={18} />
          Ajouter un bien
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: "Total des biens",
            value: stats.total,
            icon: Building2,
            description: "Biens dans le portefeuille",
          },
          {
            label: "Biens disponibles",
            value: stats.available,
            icon: CheckCircle2,
            description: "Prêts à être proposés",
          },
          {
            label: "Annonces publiées",
            value: stats.published,
            icon: Eye,
            description: "Visibles sur la plateforme",
          },
          {
            label: "Clients intéressés",
            value: stats.clients,
            icon: Users,
            description: "Intérêts enregistrés",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-surface border border-border rounded-2xl p-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-text-secondary">{item.label}</p>
                <p className="text-3xl font-bold text-text-title mt-2">
                  {item.value}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-primary/10 text-primary">
                <item.icon size={21} />
              </div>
            </div>
            <p className="text-xs text-text-tertiary mt-3">
              {item.description}
            </p>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div className="bg-surface border border-border rounded-2xl p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Filter size={17} className="text-primary" />
          <h2 className="font-semibold text-sm text-text-title">
            Recherche et filtres
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          <div className="relative xl:col-span-2">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nom du bien, bailleur, quartier..."
              className="w-full bg-background border border-border rounded-xl pl-10 pr-3 py-2.5 text-sm outline-none focus:border-primary"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
          >
            <option value="all">Tous les types</option>
            {propertyTypes.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
          >
            <option value="all">Tous les statuts</option>
            <option>Libre</option>
            <option>Occupé</option>
            <option>Réservé</option>
            <option>En construction</option>
            <option>Indisponible</option>
          </select>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
          >
            <option value="all">Toutes les villes</option>
            <option>Yaoundé</option>
            <option>Douala</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {["all", "Location", "Vente"].map((value) => (
            <button
              key={value}
              onClick={() => setTransactionFilter(value)}
              className={`px-4 py-2 rounded-lg text-xs font-medium transition ${
                transactionFilter === value
                  ? "bg-primary text-primary-foreground"
                  : "bg-background border border-border text-text-secondary"
              }`}
            >
              {value === "all" ? "Tous les biens" : value}
            </button>
          ))}
        </div>
      </div>

      {/* Liste et détails */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold text-text-title">
                Portefeuille immobilier
              </h2>
              <p className="text-xs text-text-secondary mt-1">
                {filteredProperties.length} bien(s) trouvé(s)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
            {filteredProperties.map((property) => (
              <article
                key={property.id}
                onClick={() => {
                  setSelectedProperty(property);
                  setActiveTab("details");
                }}
                className={`bg-surface border rounded-2xl overflow-hidden cursor-pointer transition hover:shadow-sm ${
                  selectedProperty?.id === property.id
                    ? "border-primary"
                    : "border-border"
                }`}
              >
                <div className="h-36 bg-background flex items-center justify-center relative">
                  <Building2
                    size={42}
                    className="text-text-tertiary"
                  />

                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="bg-surface/95 px-2.5 py-1 rounded-lg text-xs font-medium text-text-title">
                      {property.type}
                    </span>
                    {property.furnished && (
                      <span className="bg-primary/10 text-primary px-2.5 py-1 rounded-lg text-xs">
                        Meublé
                      </span>
                    )}
                  </div>

                  <span
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-lg text-xs font-medium ${statusStyles[property.status]}`}
                  >
                    {property.status}
                  </span>

                  <span className="absolute bottom-3 right-3 bg-surface/90 px-2 py-1 rounded-lg text-xs text-text-secondary flex items-center gap-1">
                    <Image size={13} />
                    {property.images} photos
                  </span>
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm text-text-title truncate">
                        {property.title}
                      </p>
                      <span className="text-[10px] text-text-tertiary">
                        {property.id}
                      </span>
                    </div>

                    <p className="flex items-center gap-1 text-xs text-text-secondary mt-2">
                      <MapPin size={13} />
                      {property.district}, {property.city}
                    </p>
                  </div>

                  <p className="text-lg font-bold text-primary">
                    {formatPrice(property.price, property.transaction)}
                  </p>

                  <div className="flex items-center gap-4 text-xs text-text-secondary border-y border-border py-3">
                    {property.bedrooms > 0 && (
                      <span className="flex items-center gap-1">
                        <BedDouble size={15} />
                        {property.bedrooms} ch.
                      </span>
                    )}
                    {property.bathrooms > 0 && (
                      <span className="flex items-center gap-1">
                        <Bath size={15} />
                        {property.bathrooms} dch.
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Maximize2 size={14} />
                      {property.surface} m²
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-[10px] text-text-tertiary">
                        Clients intéressés
                      </p>
                      <p className="text-sm font-semibold text-text-title">
                        {property.interestedClients} clients
                      </p>
                    </div>

                    <div className="flex items-center gap-1 text-xs text-primary font-medium">
                      Voir détails
                      <ArrowUpRight size={14} />
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-1">
                    <span className={`text-[10px] px-2 py-1 rounded-lg ${
                      property.published
                        ? "bg-success/10 text-success"
                        : "bg-warning/10 text-warning"
                    }`}>
                      {property.published ? "Publié" : "Non publié"}
                    </span>

                    <span className="text-[10px] text-text-tertiary">
                      Agent : {property.agent}
                    </span>
                  </div>
                </div>
              </article>
            ))}

            {filteredProperties.length === 0 && (
              <div className="col-span-full bg-surface border border-border rounded-2xl p-12 text-center">
                <Building2
                  size={35}
                  className="mx-auto text-text-tertiary mb-3"
                />
                <p className="font-medium text-text-title">
                  Aucun bien trouvé
                </p>
                <p className="text-sm text-text-secondary mt-1">
                  Essayez de modifier vos filtres.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Panneau de détails */}
        <aside className="bg-surface border border-border rounded-2xl overflow-hidden xl:sticky xl:top-5">
          {selectedProperty ? (
            <>
              <div className="p-5 border-b border-border">
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <p className="text-xs text-text-secondary">
                      {selectedProperty.id}
                    </p>
                    <h2 className="font-semibold text-text-title mt-1">
                      {selectedProperty.title}
                    </h2>
                  </div>
                  <button
                    onClick={() => setSelectedProperty(null)}
                    className="text-text-tertiary hover:text-text-title"
                    aria-label="Fermer les détails"
                  >
                    <X size={18} />
                  </button>
                </div>

                <p className="text-xl font-bold text-primary mt-3">
                  {formatPrice(
                    selectedProperty.price,
                    selectedProperty.transaction
                  )}
                </p>

                <div className="flex items-center gap-2 mt-3">
                  <span className={`text-xs px-2.5 py-1 rounded-lg ${statusStyles[selectedProperty.status]}`}>
                    {selectedProperty.status}
                  </span>
                  <span className="text-xs text-text-secondary">
                    {selectedProperty.transaction}
                  </span>
                </div>
              </div>

              <div className="flex border-b border-border">
                <button
                  onClick={() => setActiveTab("details")}
                  className={`flex-1 py-3 text-xs font-medium ${
                    activeTab === "details"
                      ? "text-primary border-b-2 border-primary"
                      : "text-text-secondary"
                  }`}
                >
                  Informations
                </button>
                <button
                  onClick={() => setActiveTab("clients")}
                  className={`flex-1 py-3 text-xs font-medium ${
                    activeTab === "clients"
                      ? "text-primary border-b-2 border-primary"
                      : "text-text-secondary"
                  }`}
                >
                  Clients potentiels
                </button>
              </div>

              {activeTab === "details" ? (
                <div className="p-5 space-y-4">
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {selectedProperty.description}
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ["Surface", `${selectedProperty.surface} m²`],
                      ["Chambres", selectedProperty.bedrooms],
                      ["Douches", selectedProperty.bathrooms],
                      ["Photos", selectedProperty.images],
                      ["Visites", selectedProperty.visits],
                      ["Clients", selectedProperty.interestedClients],
                    ].map(([label, value]) => (
                      <div key={label} className="bg-background rounded-xl p-3">
                        <p className="text-xs text-text-secondary">{label}</p>
                        <p className="font-semibold text-text-title mt-1">
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-border pt-4 space-y-3">
                    <h3 className="font-semibold text-sm text-text-title">
                      Informations du bailleur
                    </h3>

                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                        <UserRound size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-text-title">
                          {selectedProperty.bailleur}
                        </p>
                        <p className="text-xs text-text-secondary">Bailleur / propriétaire</p>
                      </div>
                    </div>

                    <p className="text-sm text-text-secondary flex items-center gap-2">
                      <Phone size={15} />
                      {selectedProperty.phone}
                    </p>

                    <p className="text-sm text-text-secondary flex items-center gap-2">
                      <MapPin size={15} />
                      {selectedProperty.address}
                    </p>

                    <p className="text-sm text-text-secondary flex items-center gap-2">
                      <UserRound size={15} />
                      Agent responsable : {selectedProperty.agent}
                    </p>
                  </div>

                  <div className="border-t border-border pt-4 space-y-3">
                    <h3 className="font-semibold text-sm text-text-title">
                      Gestion du bien
                    </h3>

                    <label className="block text-xs text-text-secondary">
                      Disponibilité
                      <select
                        value={selectedProperty.status}
                        onChange={(e) =>
                          updatePropertyStatus(
                            selectedProperty.id,
                            e.target.value as PropertyStatus
                          )
                        }
                        className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
                      >
                        <option>Libre</option>
                        <option>Occupé</option>
                        <option>Réservé</option>
                        <option>En construction</option>
                        <option>Indisponible</option>
                      </select>
                    </label>

                    <button
                      onClick={() => togglePublication(selectedProperty)}
                      className="w-full border border-border rounded-xl py-2.5 text-sm font-medium text-text-title hover:bg-background"
                    >
                      {selectedProperty.published
                        ? "Retirer de la publication"
                        : "Marquer comme publié"}
                    </button>

                    <button
                      onClick={() => deleteProperty(selectedProperty)}
                      className="w-full flex items-center justify-center gap-2 text-sm text-red-500 border border-red-500/20 rounded-xl py-2.5 hover:bg-red-500/5"
                    >
                      <Trash2 size={15} />
                      Supprimer ce bien
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-5 space-y-4">
                  <div>
                    <h3 className="font-semibold text-sm text-text-title">
                      Clients correspondant au bien
                    </h3>
                    <p className="text-xs text-text-secondary mt-1">
                      Suggestions basées sur le type, le budget et la localisation.
                    </p>
                  </div>

                  {matchingProspects.length > 0 ? (
                    matchingProspects.map((prospect) => (
                      <div
                        key={prospect.id}
                        className="border border-border rounded-xl p-3 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-medium text-sm text-text-title">
                            {prospect.name}
                          </p>
                          <span className="text-[10px] bg-success/10 text-success px-2 py-1 rounded-lg">
                            Compatible
                          </span>
                        </div>

                        <div className="text-xs text-text-secondary space-y-2">
                          <p className="flex items-center gap-2">
                            <Phone size={13} />
                            {prospect.phone}
                          </p>
                          <p className="flex items-center gap-2">
                            <Wallet size={13} />
                            Budget : {new Intl.NumberFormat("fr-FR").format(prospect.budget)} FCFA
                          </p>
                          <p className="flex items-center gap-2">
                            <MapPin size={13} />
                            {prospect.location}
                          </p>
                        </div>

                        <button
                          onClick={() =>
                            window.alert(
                              `La mise en relation de ${prospect.name} sera connectée à la messagerie CRM.`
                            )
                          }
                          className="w-full bg-primary/10 text-primary rounded-lg py-2 text-xs font-medium"
                        >
                          Préparer la mise en relation
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <Users
                        size={30}
                        className="mx-auto text-text-tertiary mb-3"
                      />
                      <p className="text-sm font-medium text-text-title">
                        Aucun client correspondant
                      </p>
                      <p className="text-xs text-text-secondary mt-1">
                        Aucun prospect de démonstration ne correspond à ce bien.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="p-10 text-center">
              <Building2
                size={35}
                className="mx-auto text-text-tertiary mb-3"
              />
              <p className="text-sm text-text-secondary">
                Sélectionnez un bien pour consulter ses informations.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Modal d'ajout */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-surface border-b border-border p-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-text-title">
                  Ajouter un bien immobilier
                </h2>
                <p className="text-xs text-text-secondary mt-1">
                  Enregistrez un nouveau bien dans le portefeuille ImoFast.
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-text-secondary"
                aria-label="Fermer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-sm text-text-secondary sm:col-span-2">
                  Nom du bien *
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Ex. Studio moderne avec balcon"
                    className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
                  />
                </label>

                <label className="text-sm text-text-secondary">
                  Type de bien
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({ ...form, type: e.target.value as PropertyType })
                    }
                    className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
                  >
                    {propertyTypes.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </label>

                <label className="text-sm text-text-secondary">
                  Opération
                  <select
                    value={form.transaction}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        transaction: e.target.value as TransactionType,
                      })
                    }
                    className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
                  >
                    <option>Location</option>
                    <option>Vente</option>
                  </select>
                </label>

                <label className="text-sm text-text-secondary">
                  Ville
                  <select
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
                  >
                    <option>Yaoundé</option>
                    <option>Douala</option>
                    <option>Bafoussam</option>
                    <option>Garoua</option>
                    <option>Kribi</option>
                    <option>Limbe</option>
                  </select>
                </label>

                <label className="text-sm text-text-secondary">
                  Quartier
                  <input
                    required
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    placeholder="Ex. Odza"
                    className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
                  />
                </label>

                <label className="text-sm text-text-secondary">
                  Prix en FCFA *
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="85000"
                    className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
                  />
                </label>

                <label className="text-sm text-text-secondary">
                  Surface en m²
                  <input
                    type="number"
                    min="0"
                    value={form.surface}
                    onChange={(e) => setForm({ ...form, surface: e.target.value })}
                    placeholder="35"
                    className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
                  />
                </label>

                <label className="text-sm text-text-secondary">
                  Nombre de chambres
                  <input
                    type="number"
                    min="0"
                    value={form.bedrooms}
                    onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                    className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
                  />
                </label>

                <label className="text-sm text-text-secondary">
                  Nombre de douches
                  <input
                    type="number"
                    min="0"
                    value={form.bathrooms}
                    onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
                    className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
                  />
                </label>

                <label className="text-sm text-text-secondary">
                  Nom du bailleur
                  <input
                    required
                    value={form.bailleur}
                    onChange={(e) => setForm({ ...form, bailleur: e.target.value })}
                    placeholder="Nom du propriétaire"
                    className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
                  />
                </label>

                <label className="text-sm text-text-secondary">
                  Téléphone du bailleur
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="6XX XXX XXX"
                    className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
                  />
                </label>

                <label className="text-sm text-text-secondary">
                  Agent responsable
                  <select
                    value={form.agent}
                    onChange={(e) => setForm({ ...form, agent: e.target.value })}
                    className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none"
                  >
                    <option>Moïse</option>
                    <option>Amina</option>
                    <option>Patrick</option>
                  </select>
                </label>

                <label className="flex items-center gap-2 text-sm text-text-title mt-6">
                  <input
                    type="checkbox"
                    checked={form.furnished}
                    onChange={(e) =>
                      setForm({ ...form, furnished: e.target.checked })
                    }
                    className="accent-primary"
                  />
                  Bien meublé
                </label>
              </div>

              <label className="block text-sm text-text-secondary">
                Description
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Décrivez les caractéristiques du bien..."
                  className="mt-2 w-full bg-background border border-border rounded-xl px-3 py-3 text-sm outline-none resize-none"
                />
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-border text-sm text-text-secondary"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium"
                >
                  Enregistrer le bien
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
