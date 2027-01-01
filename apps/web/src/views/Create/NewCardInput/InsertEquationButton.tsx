import { Functions } from '@mui/icons-material';
import { IconButton, Tooltip } from '@mui/material';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { CardSide } from 'shared/types';
import { CardNumberText } from './cardNumber';

type Props = { association: CardSide; onInsert: () => void };

const InsertEquationButton = ({ association, onInsert }: Props) => {
    const { t } = useTranslation();
    const labelId = useId();
    return (
        <>
            <Tooltip title={t('create.insertEquation')} placement="top">
                <IconButton
                    onClick={onInsert}
                    size="small"
                    aria-labelledby={labelId}
                >
                    <Functions fontSize="small" />
                </IconButton>
            </Tooltip>
            <span id={labelId} hidden>
                <CardNumberText>
                    {(number) =>
                        association === 'term'
                            ? t('create.insertEquationInTerm', { number })
                            : t('create.insertEquationInDefinition', { number })
                    }
                </CardNumberText>
            </span>
        </>
    );
};

export default InsertEquationButton;
