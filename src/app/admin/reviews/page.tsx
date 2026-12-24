import { readReviews } from '@/lib/store'
import { ReviewsView } from '@/views/Admin'
import { staffPage } from '../guard'

export default async function Page() { await staffPage(); return <ReviewsView reviews={await readReviews('true')} /> }
