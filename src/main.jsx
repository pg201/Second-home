
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimalCard, Badge, Field, Form, api } from './ui.jsx';
import Admin from './admin.jsx';
import { types, sizes, genders } from '../server/data.js';
import './style.css';

const route = () => (location.hash.slice(2) || 'home').split('/');
const go = page => { location.hash = '#/' + page; };
const shelterName = 'Second Home';

function Brand() {
  return <a className="brand" href="#/home"><span className="brand-icon" aria-hidden="true">⌂</span><span>{shelterName}<small>ANIMAL SHELTER</small></span></a>;
}
function App() {
  const [[page, param], setRoute] = useState(route);
  const [animals, setAnimals] = useState([]);
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [returnTo, setReturnTo] = useState('');
  const refresh = async () => setAnimals(await api('/animals'));

  useEffect(() => {
    function navigate() {
      setRoute(route());
      setError('');
      window.scrollTo(0, 0);
      requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }));
    }
    window.addEventListener('hashchange', navigate);
    Promise.all([refresh(), api('/me').then(setUser)])
      .catch(err => setError(err.message)).finally(() => setReady(true));
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  async function favorite(animalId) {
    if (!user) { setReturnTo(page === 'animal' ? 'animal/' + param : page); go('login'); return; }
    try { setUser(await api('/favorites/' + animalId, 'PUT', { saved: !user.favorites.includes(animalId) })); }
    catch (err) { setError(err.message); }
  }
  const cards = list => <div className="animal-grid">{list.map(animal => <AnimalCard key={animal._id} animal={animal} saved={user?.favorites.includes(animal._id) || false} onFavorite={favorite} />)}</div>;
  const animal = animals.find(item => item._id === param);
  const auth = mode => <Auth key={mode} mode={mode} onAuth={account => { setUser(account); go(returnTo || 'account'); setReturnTo(''); }} />;
  const privatePage = (content, target) => user ? content : ready && <section className="page narrow"><h1>Sign in to continue</h1><p>Use your shelter account to access this page.</p><a className="button" href="#/login" onClick={() => setReturnTo(target)}>Sign in</a></section>;

  let content;
  switch (page) {
    case 'home': content = <Home animals={animals} cards={cards} ready={ready} />; break;
    case 'animals': content = <Directory animals={animals} cards={cards} ready={ready} />; break;
    case 'animal': content = animal ? <Profile animal={animal} saved={user?.favorites.includes(animal._id)} favorite={favorite} /> : <section className="page"><h1>{ready ? 'Animal profile unavailable' : 'Loading profile…'}</h1><a href="#/animals">Browse animals</a></section>; break;
    case 'login': case 'register': content = auth(page); break;
    case 'account': content = privatePage(<Account user={user} setUser={setUser} animals={animals} cards={cards} />, 'account'); break;
    case 'apply': content = privatePage(<Adopt key={param} animal={animal} user={user} />, 'apply/' + param); break;
    case 'volunteer': content = <Volunteer user={user} />; break;
    case 'contact': content = <Contact key={param || 'general'} animals={animals} animalId={param} user={user} />; break;
    case 'admin': content = privatePage(user?.role === 'admin' ? <Admin animals={animals} refresh={refresh} /> : <section className="page"><h1>Administrator access required</h1></section>, 'admin'); break;
    default: content = <section className="page"><h1>Page unavailable</h1><a href="#/home">Go home</a></section>;
  }
  return <>
    <a className="skip" href="#main" onClick={event => { event.preventDefault(); document.getElementById('main').focus(); }}>Skip to content</a>
    <header className="site-header"><div className="header-inner"><Brand />
      <nav aria-label="Main navigation">
        <a aria-current={['animals', 'animal', 'apply'].includes(page) ? 'page' : undefined} href="#/animals">Adopt</a>
        <a aria-current={page === 'volunteer' ? 'page' : undefined} href="#/volunteer">Volunteer</a>
        <a aria-current={page === 'contact' ? 'page' : undefined} href="#/contact">Contact</a>
        {user?.role === 'admin' && <a href="#/admin">Admin</a>}
      </nav>
      <a className="outline account-link" href={user ? '#/account' : '#/login'} onClick={() => setReturnTo('')}>{user ? 'My account' : 'Sign in'}</a>
    </div></header>
    <main id="main" tabIndex="-1">{error && <p className="error global-error" role="alert">{error}</p>}{content}</main>
    <footer><div className="footer-inner"><Brand /><p>second home · Kansas City, MO</p><a href="#/contact">Hours and contact <span aria-hidden="true">↗</span></a></div></footer>
  </>;
}

function Home({ animals, cards, ready }) {
  const maple = animals.find(animal => animal.seedKey === 'maple' && animal.status === 'Available') || animals.find(animal => animal.status === 'Available');
  const featured = animals.filter(animal => animal.status === 'Available').slice(0, 3);
  return <>
    <section className="hero">
      <div className="hero-copy"><p className="eyebrow">KANSAS CITY, MISSOURI</p>
        <h1>Find your<br />new best <em>friend.</em></h1>
        <p>Meet the dogs, cats, and other animals waiting for a second home. Your new companion might be right here in Kansas City.</p>
        <div className="actions"><a className="button" href="#/animals">Meet the animals <span aria-hidden="true">↗</span></a><a className="text-link" href="#/volunteer">Become a volunteer</a></div>
      </div>
      <div className="hero-visual"><img src={maple?.photo || '/photos/maple.jpg'} alt={maple ? maple.name + ', ' + maple.breed : 'A golden retriever outside'} />
        {maple && <a className="hero-caption" href={'#/animal/' + maple._id}><span><strong>{maple.name}</strong><small>{maple.breed} · {maple.age} yrs</small></span><span aria-hidden="true">↗</span></a>}
      </div>
    </section>
    <section className="feature page"><div className="row feature-heading"><h2>Ready for a home</h2><a className="text-link" href="#/animals">See all animals <span aria-hidden="true">↗</span></a></div>
      {featured.length ? cards(featured) : <p role="status">{ready ? 'No animals are currently available.' : 'Loading animals…'}</p>}
    </section>
  </>;
}
const ageRanges = [
  { value: 'any', label: 'Any age' },
  { value: 'young', label: 'Under 2 years' },
  { value: 'adult', label: '2 to under 7 years' },
  { value: 'senior', label: '7 years and older' }
];
function Directory({ animals, cards, ready }) {
  const [filter, setFilter] = useState({});
  const breeds = [...new Set(animals.map(animal => animal.breed))].sort();
  const matches = animals.filter(animal => {
    const range = animal.age < 2 ? 'young' : animal.age < 7 ? 'adult' : 'senior';
    return (!filter.query || (animal.name + ' ' + animal.breed + ' ' + animal.type).toLowerCase().includes(filter.query.trim().toLowerCase())) &&
      (!filter.age || filter.age === 'any' || range === filter.age) &&
      ['type', 'breed', 'size', 'gender', 'status'].every(key => !filter[key] || animal[key] === filter[key]);
  });
  const update = event => setFilter({ ...filter, [event.target.name]: event.target.value });
  return <section className="page"><h1>Meet the animals</h1><p className="intro">Browse the shelter and find an animal that fits your home.</p>
    <div className="filters">
      <label className="field search"><span>Search</span><input type="search" name="query" placeholder="Name, breed, or type" value={filter.query || ''} onChange={update} /></label>
      {Object.entries({ type: types, breed: breeds, size: sizes, gender: genders, status: ['Available', 'Pending', 'Adopted'] }).map(([key, options]) =>
        <div className="field" key={key}><label htmlFor={'filter-' + key}>{key[0].toUpperCase() + key.slice(1)}</label><select id={'filter-' + key} name={key} value={filter[key] || ''} onChange={update}><option value="">Any</option>{options.map(option => <option key={option}>{option}</option>)}</select></div>)}
      <div className="field"><label htmlFor="filter-age">Age</label><select id="filter-age" name="age" value={filter.age || 'any'} onChange={update}>{ageRanges.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>
      <button className="outline" onClick={() => setFilter({})}>Clear filters</button>
    </div>
    <p className="result-count" role="status">{ready ? matches.length + (matches.length === 1 ? ' animal' : ' animals') : 'Loading animals…'}</p>
    {matches.length ? cards(matches) : ready && <p>Try changing your search or filters.</p>}
  </section>;
}
function Profile({ animal, saved, favorite }) {
  const details = { Type: animal.type, Breed: animal.breed, Age: animal.age + (animal.age === 1 ? ' year' : ' years'), Gender: animal.gender, Size: animal.size };
  const care = { Vaccinations: animal.vaccinations, 'Spay or neuter': animal.spayNeuter, Diet: animal.diet, Behavior: animal.behavior, 'Special care': animal.specialCare };
  return <section className="page"><a className="text-link back" href="#/animals">← All animals</a><div className="profile">
    <img src={animal.photo} alt={animal.name + ', ' + animal.breed} />
    <div><Badge>{animal.status}</Badge><h1>Meet {animal.name}</h1><p className="intro">{animal.description}</p>
    <dl className="details">{Object.entries(details).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <div className="actions">{animal.status === 'Available' && <a className="button" href={'#/apply/' + animal._id}>Apply to adopt</a>}
      <button className="outline" aria-pressed={!!saved} onClick={() => favorite(animal._id)}>{saved ? '♥ Saved' : '♡ Save favorite'}</button>
      <a className="text-link" href={'#/contact/' + animal._id}>Ask a question</a></div></div>
  </div><div className="panel"><h2>Medical and care information</h2><dl className="details care">{Object.entries(care).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Ask the shelter for details.'}</dd></div>)}</dl></div></section>;
}
function Auth({ mode, onAuth }) {
  const register = mode === 'register';
  return <section className="page narrow"><h1>{register ? 'Create an account' : 'Sign in'}</h1><p className="intro">Save favorites and track your adoption applications.</p>
    <Form submit={register ? 'Create account' : 'Sign in'} onSave={async data => onAuth(await api('/' + mode, 'POST', data))}>
      {register && <Field label="Full name" name="name" autoComplete="name" maxLength={120} />}
      <Field label="Email" name="email" type="email" autoComplete="email" maxLength={254} />
      <Field label="Password" name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={8} maxLength={128} />
    </Form><p>{register ? 'Already have an account?' : 'New to Second Home?'} <a className="text-link" href={register ? '#/login' : '#/register'}>{register ? 'Sign in' : 'Create an account'}</a></p>
  </section>;
}
function PersonFields({ user, phone = true, requiredPhone = true }) {
  return <>
    <Field label="Full name" name="name" value={user?.name} autoComplete="name" maxLength={120} />
    <Field label="Email" name="email" value={user?.email} type="email" autoComplete="email" maxLength={254} />
    {phone && <Field label={requiredPhone ? 'Phone' : 'Phone (optional)'} name="phone" value={user?.phone} type="tel" autoComplete="tel" required={requiredPhone} maxLength={40} />}
  </>;
}
function Account({ user, setUser, animals, cards }) {
  const [applications, setApplications] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/applications').then(setApplications).catch(err => setError(err.message)); }, []);
  const favorites = animals.filter(animal => user.favorites.includes(animal._id));
  return <section className="page"><div className="row"><h1>My account</h1><button className="outline" onClick={async () => {
    try { await api('/logout', 'POST'); setUser(null); go('home'); }
    catch (err) { setError(err.message); }
  }}>Sign out</button></div>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="panel"><h2>Profile</h2><Form submit="Save profile" success="Your profile was updated." onSave={async data => setUser(await api('/me', 'PATCH', data))}><PersonFields user={user} requiredPhone={false} /></Form></div>
    <div className="panel"><h2>Adoption applications</h2>
      {!applications && !error && <p role="status">Loading applications…</p>}
      {applications?.length === 0 && <p>You have no adoption applications yet.</p>}
      {applications?.map(item => <article className="record row" key={item._id}><div><h3>{item.animalName}</h3><p>Submitted {new Date(item.createdAt).toLocaleDateString()}</p></div><Badge>{item.status}</Badge></article>)}
    </div>
    <h2>Saved animals</h2>{favorites.length ? cards(favorites) : <p>You have no saved animals yet. <a href="#/animals">Browse animals</a></p>}
  </section>;
}
function Adopt({ animal, user }) {
  const [submitted, setSubmitted] = useState(false);
  if (!animal || animal.status !== 'Available') return <section className="page"><h1>Applications are closed</h1><a href="#/animals">Browse animals</a></section>;
  return <section className="page narrow"><h1>Apply to adopt {animal.name}</h1>
    {submitted ? <div className="panel"><p className="success" role="status">Your application was submitted.</p><a className="text-link" href="#/account">Track your application ↗</a></div> :
    <Form submit="Submit application" onSave={async data => { await api('/applications', 'POST', { ...data, animalId: animal._id }); setSubmitted(true); }}>
      <PersonFields user={user} />
      <Field label="Describe your living situation" name="livingSituation" area maxLength={2000} />
      <Field label="Describe your pet ownership experience" name="experience" area maxLength={2000} />
    </Form>}
  </section>;
}
function Volunteer({ user }) {
  const [opportunities, setOpportunities] = useState([]);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => { api('/opportunities').then(setOpportunities).catch(err => setError(err.message)); }, []);
  return <section className="page"><h1>Volunteer with us</h1><p className="intro">Give shelter animals exercise, company, and a little extra care.</p>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="opportunity-grid">{opportunities.map(option => <article className="panel" key={option.id}><h2>{option.title}</h2><p><strong>{option.schedule}</strong></p><p>{option.description}</p></article>)}</div>
    <div className="panel"><h2>Volunteer application</h2>
    {submitted ? <p className="success" role="status">Your volunteer application was submitted.</p> : opportunities.length > 0 &&
      <Form submit="Submit volunteer application" onSave={async data => { await api('/volunteers', 'POST', data); setSubmitted(true); }}>
        <PersonFields user={user} />
        <Field label="Opportunity" name="opportunity" options={[{ value: '', label: 'Choose an opportunity' }, ...opportunities.map(option => ({ value: option.id, label: option.title }))]} />
        <Field label="When are you available?" name="availability" maxLength={1000} area />
        <Field label="Relevant experience (optional)" name="experience" maxLength={2000} area required={false} />
      </Form>}
    </div>
  </section>;
}
function Contact({ animals, animalId, user }) {
  const [submitted, setSubmitted] = useState(false);
  return <section className="page"><h1>Contact the shelter</h1>
    <div className="contact-grid"><article className="panel"><h2>Plan a visit</h2><p>100 Shelter Lane<br />Kansas City, MO 64106</p>
      <p><a href="tel:+18165550148">(816) 555-0148</a><br /><a href="mailto:hello@secondhome">hello@secondhome</a></p>
      <h3>Hours</h3><p>Tuesday–Friday, noon–6 p.m.<br />Saturday–Sunday, 10 a.m.–4 p.m.<br />Monday, closed</p>
      <h3>Social media</h3><p><a href="https://www.instagram.com/">Instagram</a> · <a href="https://www.facebook.com/">Facebook</a></p><p className="muted"> </p>
    </article><article className="panel"><h2>Send a message</h2>
      {submitted ? <p className="success" role="status">Your message was sent to the shelter inbox.</p> :
        <Form key={animalId || 'general'} submit="Send message" onSave={async data => { await api('/messages', 'POST', data); setSubmitted(true); }}>
          <PersonFields user={user} phone={false} />
          <Field label="Animal (optional)" name="animalId" value={animalId} required={false} options={[
            { value: '', label: 'General question' }, ...animals.map(item => ({ value: item._id, label: item.name }))]} />
          <Field label="Message" name="message" area maxLength={3000} />
        </Form>}
    </article></div>
  </section>;
}
createRoot(document.getElementById('root')).render(<App />);
