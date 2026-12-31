import '../style.css'
import '../panel.css'
import Head from 'next/head'
export default function App({Component,pageProps}){
 return <><Head><title>Temel Bilgi Teknolojileri · Alıştırma</title></Head><Component {...pageProps}/></>
}
