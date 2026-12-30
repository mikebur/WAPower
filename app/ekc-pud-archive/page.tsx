import data from '@/data/ekc-archive.json'
import Catalog from './Catalog'

export default function Index() {
  return <Catalog pages={data.pages} documents={data.documents} missing={data.missing} />
}
