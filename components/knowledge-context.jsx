'use client';
import {createContext,useContext} from 'react';
const Context=createContext({knowledgeNodes:[],sources:[]});
export const KnowledgeProvider=Context.Provider;
export const useKnowledge=()=>useContext(Context);
