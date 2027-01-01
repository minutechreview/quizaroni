import React, { useState } from 'react';
import { Box, Pagination, Skeleton } from '@mui/material';
import HomeNoResults from './HomeNoResults';
import { HomeSetGrid } from './HomeStyles';
import { Studyset } from 'shared/types';
import HomeStudySetCard from './HomeStudySetCard';
import { motion } from 'framer-motion';

type Props = {
    studysets: Studyset[];
    isLoading?: boolean;
    // Cards due per set, undefined until the first count is done.
    dueCounts?: ReadonlyMap<string, number>;
};

const cardsPerPage = 6;

const HomeGridView = ({ studysets, isLoading = false, dueCounts }: Props) => {
    const [page, setPage] = useState<number>(1);

    const onPageChange = (
        _event: React.ChangeEvent<unknown>,
        value: number
    ) => {
        setPage(value);
    };

    const numPages = Math.ceil(studysets.length / cardsPerPage);
    // A search can leave fewer pages than the one that was open.
    const currentPage = Math.min(page, numPages);

    // Paginate the study sets
    const paginatedStudySets = studysets.slice(
        (currentPage - 1) * cardsPerPage,
        currentPage * cardsPerPage
    );

    if (isLoading) {
        return (
            <HomeSetGrid>
                {Array.from({ length: 6 }).map((_, index) => (
                    <Box key={index} sx={{ padding: '1.25rem' }}>
                        <Skeleton
                            variant="rectangular"
                            height="15rem"
                            sx={{ borderRadius: '0.75rem' }}
                        />
                    </Box>
                ))}
            </HomeSetGrid>
        );
    }

    if (studysets.length === 0) return <HomeNoResults />;

    return (
        <>
            <HomeSetGrid>
                {paginatedStudySets.map((studyset, index) => (
                    <motion.div
                        key={studyset.studysetUUID}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                            duration: 0.3,
                            delay: index * 0.05,
                            ease: [0.4, 0, 0.2, 1],
                        }}
                    >
                        <HomeStudySetCard
                            studyset={studyset}
                            dueCount={dueCounts?.get(studyset.studysetUUID)}
                        />
                    </motion.div>
                ))}
            </HomeSetGrid>
            <Pagination
                onChange={onPageChange}
                count={numPages}
                page={currentPage}
            />
        </>
    );
};

export default HomeGridView;
