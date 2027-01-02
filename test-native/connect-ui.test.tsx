import React from 'react';
import {fireEvent,render,screen} from '@testing-library/react-native';
import {describe,it,expect,jest} from '@jest/globals';
import {Button,InlineError,Notice,Loading} from '../src/components/connect/ui';
import {audienceChoices} from '../src/connect/audience';
import type {Membership} from '../src/connect/types';
jest.mock('@expo/vector-icons/MaterialIcons',()=>()=>null);

describe('shared mobile feedback and access UI',()=>{
  it('a disabled save cannot be repeated; enabled button is actionable',async()=>{
    const onPress=jest.fn();
    const view=await render(<Button title="Publish" busy onPress={onPress}/>);
    await fireEvent.press(screen.getByRole('button',{name:'Publish'}));
    expect(onPress).not.toHaveBeenCalled();
    await view.rerender(<Button title="Publish" onPress={onPress}/>);
    await fireEvent.press(screen.getByRole('button',{name:'Publish'}));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
  it('error and retry are visible to assistive technologies',async()=>{
    const retry=jest.fn();
    await render(<><InlineError message="Network unavailable"/><Notice title="Feed unavailable" detail="Try reconnecting" onRetry={retry}/></>);
    expect(screen.getByRole('alert')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button',{name:'Retry'}));
    expect(retry).toHaveBeenCalledTimes(1);
  });
  it('loading is distinct from zero-content state',async()=>{
    const view=await render(<Loading label="Loading your feed…"/>);
    expect(screen.getByText('Loading your feed…')).toBeTruthy();
    await view.rerender(<Notice title="Start the conversation" detail="No posts yet"/>);
    expect(screen.queryByText('Loading your feed…')).toBeNull();
    expect(screen.getByText('No posts yet')).toBeTruthy();
  });
  it('audience options derive from actual membership and omit missing groups',()=>{
    const membership:Membership={id:'membership',organization:{id:'org',name:'Demo',slug:'demo',description:''},role:'member',cohort:'2028',team:''};
    expect(audienceChoices(membership).map(c=>c.value)).toEqual(['organization','cohort']);
    expect(audienceChoices({...membership,team:'Development'}).find(c=>c.value==='team')?.group).toBe('Development');
  });
});
