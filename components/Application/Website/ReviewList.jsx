import Image from 'next/image'
import React from 'react'
import usericon from '@/public/assests/images/user.png'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import { IoStar } from 'react-icons/io5'
dayjs.extend(relativeTime);

const ReviewList = ({ review }) => {
    return (
        <div className="flex gap-5">
            <div className="w-[60px]">
                <Image
                    src={review?.avatar?.url || usericon.src}
                    width={55}
                    height={55}
                    alt="user icon"
                    className="rounded-lg"
                />
            </div>

            <div className='w-[calc(100%-100px)]'>
                <div>
                    {review?.title && <h4 className='text-xl font-semibold'>{review.title}</h4>}
                    <p className='flex gap-2 items-center'>
                        <span className='font-medium'>{review?.reviewedBy}</span>
                        <span className='ml-3 text-gray-500'>{dayjs(review?.createdAt).fromNow()}</span>
                        <span className='flex items-center text-xs gap-1'>({review.rating} <IoStar className='text-yellow-500 '/>)</span>
                        {review?.verifiedPurchase && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">Verified purchase</span>}
                    </p>
                    {review?.review && <p className='mt-3 whitespace-pre-line text-gray-600'>{review.review}</p>}
                    {review?.images?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                            {review.images.map((image) => image?.secure_url && (
                                <a key={image._id} href={image.secure_url} target="_blank" rel="noreferrer" aria-label="Open customer review photo" className="relative block size-20 overflow-hidden rounded-lg border border-gray-200">
                                    <Image src={image.secure_url} fill unoptimized alt={image.alt || 'Customer review photo'} className="object-cover" />
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            </div>

        </div>
    )
}

export default ReviewList
