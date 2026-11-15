import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Trash2, Plus } from "lucide-react";
import { api } from "../api";

export default function Profile({ user, showToast }) {
  const [addresses,setAddresses]=useState([]);
  const [show,setShow]=useState(false);
  const [form,setForm]=useState({houseNumber:"",street:"",city:"",state:"",pincode:"",landmark:""});
  useEffect(()=>{api.addresses.all().then(setAddresses).catch(e=>showToast(e.message,"error"))},[]);
  async function add(e){e.preventDefault();try{const a=await api.addresses.add(form);setAddresses(p=>[...p,a]);setShow(false);setForm({houseNumber:"",street:"",city:"",state:"",pincode:"",landmark:""});showToast("Address added.");}catch(e){showToast(e.message,"error")}}
  async function remove(id){try{await api.addresses.remove(id);setAddresses(p=>p.filter(a=>a.id!==id));showToast("Address removed.");}catch(e){showToast(e.message,"error")}}
  return <main className="container profile-page">
    <div className="profile-hero"><div className="profile-avatar">{(user?.email||"U").charAt(0).toUpperCase()}</div><div><p className="section-kicker">ACCOUNT</p><h1>{user?.email}</h1><p>Customer account</p></div></div>
    <section className="profile-section"><div className="section-heading"><div><p className="section-kicker">SAVED PLACES</p><h2>Your addresses</h2></div><button className="secondary-btn" onClick={()=>setShow(!show)}><Plus size={17}/> Add address</button></div>
    {show&&<form className="address-form" onSubmit={add}>{Object.keys(form).map(k=><input key={k} required={k!=="landmark"} placeholder={k.replace(/([A-Z])/g," $1")} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/>) }<button className="primary-btn">Save address</button></form>}
    <div className="saved-addresses">{addresses.map(a=><div className="saved-address" key={a.id}><MapPin/><div><b>{a.houseNumber}, {a.street}</b><p>{a.city}, {a.state} - {a.pincode}</p>{a.landmark&&<small>Near {a.landmark}</small>}</div><button className="remove-btn" onClick={()=>remove(a.id)}><Trash2 size={17}/></button></div>)}</div>
    </section>
    <Link to="/orders" className="secondary-btn">View order history</Link>
  </main>
}