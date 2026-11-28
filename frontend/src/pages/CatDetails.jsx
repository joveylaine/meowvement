import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { UPLOADS_URL } from '../api';

export default function CatDetails() {
  const { id } = useParams();
  const [cat, setCat] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/cats/${id}`)
      .then((res) => setCat(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Something went wrong'));
  }, [id]);

  if (error) return <div><p className="error">{error}</p><Link to="/cats">Back to cats</Link></div>;
  if (!cat) return <p>Loading...</p>;

  return (
    <div>
      <Link to="/cats" className="terms-back">&larr; Back to cats</Link>
      <div className="cat-detail">
        {cat.photo ? (
          <img src={UPLOADS_URL + cat.photo} alt={cat.name} />
        ) : (
          <div className="no-photo big">No photo</div>
        )}
        <div className="cat-detail-info">
          <span className="dash-eyebrow">Ready for Adoption</span>
          <h2>{cat.name}</h2>

          <div className="tags" style={{ marginBottom: 14 }}>
            <span className="badge">{cat.gender}</span>
            {cat.age && <span className="badge">{cat.age.split(' (')[0]}</span>}
            {cat.color && <span className="badge">{cat.color}</span>}
            {cat.vaccinated ? <span className="badge status-rescued">Vaccinated</span> : null}
            {cat.neutered ? <span className="badge status-rescued">Spayed / Neutered</span> : null}
          </div>

          <p style={{ lineHeight: 1.65 }}>{cat.description || 'No description yet.'}</p>

          <div className="agreement" style={{ marginTop: 14 }}>
            <p><strong>Age Group:</strong> {cat.age || 'Unknown'}</p>
            <p><strong>Coat &amp; Appearance:</strong> {cat.color || 'Unknown'}{cat.breed ? ` (${cat.breed})` : ''}</p>
            <p><strong>Medical Status:</strong> {cat.vaccinated ? 'Vaccinated' : 'Needs vaccination'} &bull; {cat.neutered ? 'Spayed / Neutered' : 'Not yet neutered'}</p>
          </div>

          <Link className="btn" to={`/cats/${cat.id}/adopt`}>Adopt {cat.name}</Link>
        </div>
      </div>
    </div>
  );
}