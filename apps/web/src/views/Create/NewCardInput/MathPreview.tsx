import { Box, Typography } from '@mui/material';
import { splitMath } from '@quizaroni/shared-types';
import CardText from 'components/CardText/CardText';
import { useMathRenderer } from 'components/CardText/useMathRenderer';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cardTextSx } from 'styles/cardText';
import { endsInsideFormula } from './openFormula';

const DELAY = 300;

type Props = {
    text: string | undefined;
    /** The card's own text color, if it has one. */
    color: string | undefined;
};

/** Shows a field's text as its card will, once it holds a formula. */
const MathPreview = ({ text = '', color }: Props) => {
    const { t } = useTranslation();
    const [settled, setSettled] = useState(text);
    useEffect(() => {
        const timer = setTimeout(() => setSettled(text), DELAY);
        return () => clearTimeout(timer);
    }, [text]);

    const formulas = useMemo(
        () => splitMath(settled).filter(({ kind }) => kind !== 'text'),
        [settled]
    );
    const render = useMathRenderer(formulas.length > 0);
    const hasMistake = useMemo(
        () =>
            render !== null &&
            formulas.some(
                ({ kind, value }) => render(value, kind === 'display') === null
            ),
        [formulas, render]
    );
    const isUnfinished = useMemo(() => endsInsideFormula(settled), [settled]);
    if (formulas.length === 0 && !isUnfinished) return null;
    return (
        <Box sx={{ mt: '0.75rem', color }}>
            <Typography
                variant="caption"
                color={color ? 'inherit' : 'text.secondary'}
                component="p"
            >
                {t('create.mathPreview')}
            </Typography>
            <Typography component="div" sx={cardTextSx}>
                <CardText text={settled} />
            </Typography>
            {(hasMistake || isUnfinished) && (
                <Typography
                    variant="caption"
                    color={color ? 'inherit' : 'text.secondary'}
                    component="p"
                >
                    {t('create.mathMistake')}
                </Typography>
            )}
        </Box>
    );
};

export default MathPreview;
